// The sign-in project on Google Firebase. These values are public by design: firestore.rules is what keeps each person's data private.
// null turns sign-in off, and everything stays on the device.
const live = { apiKey: 'AIzaSyBoCEHQufSAEWRHRQqLDuvogy8g-xDdJPE', projectId: 'no-hands-25349', clientId: '572009409622-lfoair3pe3bns0l7tcfaf0m59es6da1q.apps.googleusercontent.com' };
export const ACCOUNTS = localStorage['nohands-try'] ? live : null; // hidden until it has been tried with a real account
