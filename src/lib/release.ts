import metadata from '#root/config/ui-release.json' with { type: 'json' }
declare const __UI_VERSION__: string
declare const __SETUP_VERSION__: string
export default { ...metadata, version: __UI_VERSION__, nativeVersion: __SETUP_VERSION__ }
