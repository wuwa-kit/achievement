use crate::{memory, nettrace};
use anyhow::{Context, Result, ensure};
use std::{collections::BTreeMap, fs, path::Path};

/// Compare a captured trace and memory records with saved, previously verified snapshots.
pub fn verify(directory: &Path) -> Result<()> {
    let heap = nettrace::parse(
        std::io::BufReader::new(fs::File::open(directory.join("heap.nettrace"))?),
        || {},
    )?;
    let expected: serde_json::Value =
        serde_json::from_slice(&fs::read(directory.join("objects.json"))?)?;
    ensure!(
        serde_json::to_value(&heap)?["objects"] == expected["objects"],
        "model addresses differ"
    );
    ensure!(heap.objects.len() == 1, "expected one model");
    let mut snapshots = Vec::new();
    for name in ["first", "second"] {
        let bytes = fs::read(directory.join(format!("{name}.json")))?;
        let expected: memory::Snapshot =
            serde_json::from_slice(bytes.strip_prefix(&[239, 187, 191]).unwrap_or(&bytes))?;
        let reads: BTreeMap<String, Vec<u8>> =
            serde_json::from_slice(&fs::read(directory.join(format!("{name}-memory.json")))?)?;
        let mut reader = memory::Reader::with_reader(|address, size| {
            reads
                .get(&format!("{address}:{size}"))
                .cloned()
                .context("missing recorded memory read")
        });
        let actual = reader.snapshot(expected.pid, heap.objects[0].address)?;
        expected.matches(&actual)?;
        println!(
            "{name}: {} achievements, groups and totals match saved snapshot",
            actual.count()
        );
        snapshots.push(actual);
    }
    snapshots[0].matches(&snapshots[1])?;
    Ok(())
}
