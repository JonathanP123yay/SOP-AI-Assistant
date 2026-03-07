# Firebase Setup Guide for Express AI

## Current Status
The app is running and ready! To add Firebase integration, follow these steps:

## Step 1: Install Firebase Package
In the Replit terminal, run:
```bash
npm install firebase
```

## Step 2: Add Firebase Configuration to Replit Secrets
1. Click the **Secrets/Environment Variables** icon (lock icon) in Replit
2. Add the following environment variables from your Firebase project:

```
VITE_FIREBASE_API_KEY=YOUR_ACTUAL_GOOGLE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=expressai--by-jp-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=expressai--by-jp-ai
VITE_FIREBASE_STORAGE_BUCKET=expressai--by-jp-ai.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=878270987313
VITE_FIREBASE_APP_ID=1:878270987313:web:996791f5e91cf4bed42910
VITE_FIREBASE_MEASUREMENT_ID=G-7BJC4Q0CV5
```

**Note:** Replace `YOUR_ACTUAL_GOOGLE_API_KEY` with your actual API key from Firebase Console.

## Step 3: Create Firebase Configuration File
Create a file at `client/src/lib/firebase.ts`:

```typescript
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
```

## Step 4: Use Firebase in Your App
You can now use Firebase anywhere:

```typescript
// Authentication
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";

// Firestore
import { db } from "@/lib/firebase";
import { collection, query, getDocs } from "firebase/firestore";

// Storage
import { storage } from "@/lib/firebase";
```

## Getting Your Firebase Credentials
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `expressai--by-jp-ai`
3. Click **Project Settings** (gear icon)
4. Scroll to "Your apps" and find your web app
5. Copy your Firebase config object - this contains all the values you need

## Next Steps
- Use Firestore to store your data
- Implement authentication with Firebase Auth
- Store files with Cloud Storage
- Set up Firestore security rules in Firebase Console

All files are prepared and ready to use once you complete the above steps!
