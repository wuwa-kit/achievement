use anyhow::{Result, ensure};
use std::{fs, time::Duration};

fn main() -> Result<()> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    if args.len() == 2 && args[0] == "fixtures" {
        fs::create_dir_all(&args[1])?;
        for (name, uid, completed, stars) in [
            ("account-a.json", "10001", 1, 5),
            ("account-b.json", "10002", 2, 15),
        ] {
            let achievements: Vec<_> = [100402,100403,100411].into_iter().enumerate().map(|(index, id)| {
                let done = index < completed;
                serde_json::json!({"id":id,"previousId":if index == 0 {-1} else {[100402,100403,100411][index-1]},"nextId":if index == 2 {-1} else {[100402,100403,100411][index+1]},"currentProgress":if done {[50,100,200][index]} else {0},"maxProgress":([50,100,200][index]),"hasGetReward":done,"finishTimeRaw":if done {Some(1700000000)} else {None}})
            }).collect();
            let payload = serde_json::json!({"schemaVersion":3,"kind":"account-progress","complete":true,"uid":uid,"capturedAt":"2020-01-02T00:00:00Z","resourceFingerprint":"synthetic-test","count":3,"completedCount":completed,"starCount":stars,"achievements":achievements,"groupStates":[{"id":1004,"unlocked":true}]});
            fs::write(
                std::path::Path::new(&args[1]).join(name),
                serde_json::to_vec_pretty(&payload)?,
            )?;
        }
        return Ok(());
    }
    ensure!(
        args.len() == 3 && args[0] == "serve",
        "serve PAYLOAD TICKET"
    );
    let bytes = fs::read(&args[1])?;
    let payload = serde_json::from_slice(bytes.strip_prefix(&[239, 187, 191]).unwrap_or(&bytes))?;
    tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()?
        .block_on(async {
            let (url, session) = wuwa_transfer::start_for("http://127.0.0.1:14231", payload).await?;
            fs::write(&args[2], url)?;
            while !session.received() {
                tokio::time::sleep(Duration::from_millis(10)).await;
            }
            session.stop();
            println!("Received");
            Ok(())
        })
}
