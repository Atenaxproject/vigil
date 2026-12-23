// Prompt 93: demo mode. One build flag turns any deployment into an open demo
// that runs on made-up data built into the app. No database, no AI calls, no
// sign-in. Nothing a visitor types is stored on the server, and the browser
// copy resets on every visit, so no real record can ever reach the demo.
export const DEMO_MODE: boolean = process.env.NEXT_PUBLIC_VIGIL_DEMO === '1'
