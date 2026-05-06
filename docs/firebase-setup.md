# Firebase Setup Guide

Step-by-step guide to set up Firebase Remote Config and App Check for the chat-app backend.

---

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Create a project"** (or "Add project")
3. Project name: `appnation-chat-app` (or any name you prefer)
4. Disable Google Analytics (not needed for this project)
5. Click **"Create project"**
6. Wait for project creation → Click **"Continue"**

---

## Step 2: Generate Service Account Key

The NestJS backend uses `firebase-admin` SDK which authenticates via a service account JSON file.

1. In Firebase Console → click the **gear icon** (top-left) → **"Project settings"**
2. Go to **"Service accounts"** tab
3. Click **"Generate new private key"**
4. Click **"Generate key"** in the confirmation dialog
5. A JSON file downloads — rename it to `firebase-service-account.json`
6. Move it to the project root: `chat-app/firebase-service-account.json`

**IMPORTANT:** This file contains secrets. It is already in `.gitignore` — never commit it.

Add to `.gitignore` if not already present:

```text
firebase-service-account.json
```

---

## Step 3: Set Up Remote Config

Remote Config is where feature flags live. The backend reads these values at runtime.

### 3.1 Enable Remote Config

1. In Firebase Console → left sidebar → **"Run"** section → **"Remote Config"**
2. If first time: click **"Create configuration"**

### 3.2 Create Feature Flag Parameters

Click **"Add parameter"** for each flag:

#### Parameter 1: STREAMING_ENABLED

- Parameter name: `STREAMING_ENABLED`
- Data type: **Boolean**
- Default value: `true`
- Description: "Controls SSE streaming vs JSON response on completion endpoint"

#### Parameter 2: PAGINATION_LIMIT

- Parameter name: `PAGINATION_LIMIT`
- Data type: **Number**
- Default value: `20`
- Description: "Max items returned in chat list (range: 10-100)"

#### Parameter 3: AI_TOOLS_ENABLED

- Parameter name: `AI_TOOLS_ENABLED`
- Data type: **Boolean**
- Default value: `true`
- Description: "Controls whether AI can use mocked tools in completion"

#### Parameter 4: CHAT_HISTORY_ENABLED

- Parameter name: `CHAT_HISTORY_ENABLED`
- Data type: **Boolean**
- Default value: `true`
- Description: "Full message history vs last 10 messages"

#### Parameter 5: RATE_LIMIT_PER_MINUTE

- Parameter name: `RATE_LIMIT_PER_MINUTE`
- Data type: **Number**
- Default value: `60`
- Description: "Max requests per minute on completion endpoint"

### 3.3 Create Conditions (Tier-based)

Conditions allow different flag values per user tier.

1. Click **"Conditions"** tab (top of Remote Config page)
2. Click **"Add condition"**

#### Condition: Free Tier

- Name: `Free Tier Users`
- Applies if: **Custom signal** → `tier` **equals** `FREE`
- Color: pick any

#### Condition: Startup Tier

- Name: `Startup Tier Users`
- Applies if: **Custom signal** → `tier` **equals** `STARTUP`
- Color: pick any

#### Condition: Enterprise Tier

- Name: `Enterprise Tier Users`
- Applies if: **Custom signal** → `tier` **equals** `ENTERPRISE`
- Color: pick any

### 3.4 Set Conditional Values

Go back to each parameter and add conditional values:

#### STREAMING_ENABLED

| Condition | Value |
| --------- | ----- |
| Free Tier Users | `false` |
| Startup Tier Users | `true` |
| Enterprise Tier Users | `true` |
| Default | `true` |

#### PAGINATION_LIMIT

| Condition | Value |
| --------- | ----- |
| Free Tier Users | `10` |
| Startup Tier Users | `20` |
| Enterprise Tier Users | `100` |
| Default | `20` |

#### AI_TOOLS_ENABLED

| Condition | Value |
| --------- | ----- |
| Free Tier Users | `false` |
| Startup Tier Users | `true` |
| Enterprise Tier Users | `true` |
| Default | `true` |

#### CHAT_HISTORY_ENABLED

| Condition | Value |
| --------- | ----- |
| Free Tier Users | `false` |
| Startup Tier Users | `true` |
| Enterprise Tier Users | `true` |
| Default | `true` |

#### RATE_LIMIT_PER_MINUTE

| Condition | Value |
| --------- | ----- |
| Free Tier Users | `20` |
| Startup Tier Users | `60` |
| Enterprise Tier Users | `120` |
| Default | `60` |

### 3.5 Publish Changes

Click **"Publish changes"** button (top-right). Confirm in the dialog.

---

## Step 4: Set Up App Check

App Check protects your backend from unauthorized clients.

### 4.1 Enable App Check

1. In Firebase Console → left sidebar → **"Build"** section → **"App Check"**
2. If first time: click **"Get started"**

### 4.2 Register Your App

For this case study, we are using App Check in **debug/mock mode** on the backend. No real app registration is needed.

In production, you would:
1. Register your iOS/Android/Web apps
2. Choose an attestation provider (DeviceCheck, Play Integrity, reCAPTCHA)
3. Enforce App Check on your backend

For now, the backend's `AppCheckGuard` will:
- **Production:** verify the `X-Firebase-AppCheck` token via `firebase-admin`
- **Development:** bypass verification (mock mode)

No additional Firebase Console setup needed for App Check in development.

---

## Step 5: Configure Environment Variables

After completing the above steps, update your `.env` file:

```env
# Firebase
FIREBASE_PROJECT_ID=appnation-chat-app
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
```

The `firebase-admin` SDK in the backend will use these to initialize.

---

## Step 6: Verify Setup

Once the NestJS app is running, verify Firebase integration:

1. **Remote Config:** Check app logs on startup — should see "Firebase Remote Config loaded: 5 parameters"
2. **Feature Flags:** Call any protected endpoint — the response should respect the flag values from Firebase
3. **App Check:** In development, requests without App Check header should pass (mock mode)

---

## Changing Feature Flags at Runtime

This is the whole point of using Firebase Remote Config:

1. Go to Firebase Console → Remote Config
2. Change a parameter value (e.g., set STREAMING_ENABLED to `false`)
3. Click **"Publish changes"**
4. Backend picks up the change within 60 seconds (cache refresh interval)
5. No restart, no deploy needed

---

## File Checklist

After completing this guide, you should have:

- [x] Firebase project created
- [x] `firebase-service-account.json` in project root (gitignored)
- [x] 5 Remote Config parameters created with conditional values
- [x] 3 conditions created (Free, Startup, Enterprise tiers)
- [x] `.env` updated with Firebase config
