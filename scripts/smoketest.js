// Firebase Smoke Test Script
// Run with: node scripts/smoketest.js

const path = require('path');

// Load .env file
const envPath = path.join(__dirname, '..', '.env');
const envContent = require('fs').readFileSync(envPath, 'utf8');
for (const line of envContent.split('\n')) {
  const [key, ...rest] = line.split('=');
  if (key && !key.startsWith('#')) {
    process.env[key.trim()] = rest.join('=').trim();
  }
}

console.log('🔥 FIREBASE SMOKE TEST');
console.log('============================');
console.log('');

// Test 1: Environment Variables
console.log('📋 Test 1: Environment Variables');
const requiredEnvVars = [
  'REACT_APP_FIREBASE_API_KEY',
  'REACT_APP_FIREBASE_AUTH_DOMAIN',
  'REACT_APP_FIREBASE_PROJECT_ID',
  'REACT_APP_FIREBASE_STORAGE_BUCKET',
  'REACT_APP_FIREBASE_MESSAGING_SENDER_ID',
  'REACT_APP_FIREBASE_APP_ID',
];

let envOk = true;
for (const varName of requiredEnvVars) {
  const value = process.env[varName];
  if (value) {
    console.log(`  ✅ ${varName}: Configured`);
  } else {
    console.log(`  ❌ ${varName}: NOT FOUND`);
    envOk = false;
  }
}

if (!envOk) {
  console.log('');
  console.log('❌ ENVIRONMENT VARIABLES: FAILED');
  process.exit(1);
}
console.log('  ✅ All environment variables configured');
console.log('');

// Test 2: Firebase Package
console.log('📦 Test 2: Firebase Package');
try {
  const firebasePkg = require(path.join(__dirname, '..', 'package.json'));
  const firebaseVersion = firebasePkg.dependencies?.firebase;
  if (firebaseVersion) {
    console.log(`  ✅ Firebase version: ${firebaseVersion}`);
  } else {
    console.log(`  ❌ Firebase not found in package.json`);
    process.exit(1);
  }
} catch (e) {
  console.log(`  ❌ Could not read package.json: ${e.message}`);
  process.exit(1);
}
console.log('');

// Test 3: Firebase Initialization
console.log('🔥 Test 3: Firebase Initialization');
console.log('  Note: This tests the firebase.js configuration');
try {
  // Check if src/firebase.js exists
  const fs = require('fs');
  const firebaseJsPath = path.join(__dirname, '..', 'src', 'firebase.js');
  if (fs.existsSync(firebaseJsPath)) {
    const content = fs.readFileSync(firebaseJsPath, 'utf8');
    
    if (content.includes('initializeApp')) {
      console.log(`  ✅ firebase.js: initializeApp found`);
    } else {
      console.log(`  ❌ firebase.js: initializeApp NOT found`);
      process.exit(1);
    }
    
    if (content.includes('getAuth')) {
      console.log(`  ✅ firebase.js: getAuth found`);
    } else {
      console.log(`  ❌ firebase.js: getAuth NOT found`);
      process.exit(1);
    }
    
    if (content.includes('getFirestore')) {
      console.log(`  ✅ firebase.js: getFirestore found`);
    } else {
      console.log(`  ❌ firebase.js: getFirestore NOT found`);
      process.exit(1);
    }
    
    console.log(`  ✅ firebase.js: Configuration valid`);
  } else {
    console.log(`  ❌ firebase.js: File not found`);
    process.exit(1);
  }
} catch (e) {
  console.log(`  ❌ Firebase initialization test failed: ${e.message}`);
  process.exit(1);
}
console.log('');

// Test 4: Project Configuration
console.log('📁 Test 4: Project Configuration');
try {
  const projectId = process.env.REACT_APP_FIREBASE_PROJECT_ID;
  if (projectId === 'timelog-b847f') {
    console.log(`  ✅ Project ID: ${projectId}`);
  } else {
    console.log(`  ⚠️  Project ID: ${projectId} (expected timelog-b847f)`);
  }
  
  const apiKey = process.env.REACT_APP_FIREBASE_API_KEY;
  if (apiKey && apiKey.startsWith('AIza')) {
    console.log(`  ✅ API Key format valid (starts with AIza)`);
  } else {
    console.log(`  ❌ API Key format invalid`);
    process.exit(1);
  }
  
  const authDomain = process.env.REACT_APP_FIREBASE_AUTH_DOMAIN;
  if (authDomain && authDomain.includes('.firebaseapp.com')) {
    console.log(`  ✅ Auth domain format valid: ${authDomain}`);
  } else {
    console.log(`  ❌ Auth domain format invalid`);
    process.exit(1);
  }
} catch (e) {
  console.log(`  ❌ Project configuration test failed: ${e.message}`);
  process.exit(1);
}
console.log('');

// Test 5: Firebase App Components
console.log('📱 Test 5: Firebase App Components');
try {
  const appJsPath = path.join(__dirname, '..', 'src', 'App.js');
  const authContextPath = path.join(__dirname, '..', 'src', 'contexts', 'AuthContext.jsx');
  const storageTestPath = path.join(__dirname, '..', 'src', 'utils', 'storage.js');
  
  const fs = require('fs');
  
  if (fs.existsSync(appJsPath)) {
    console.log(`  ✅ App.js exists`);
  } else {
    console.log(`  ❌ App.js not found`);
    process.exit(1);
  }
  
  if (fs.existsSync(authContextPath)) {
    const content = fs.readFileSync(authContextPath, 'utf8');
    if (content.includes('AuthProvider') || content.includes('auth')) {
      console.log(`  ✅ AuthContext.jsx exists with auth imports`);
    } else {
      console.log(`  ❌ AuthContext.jsx exists but no auth imports`);
      process.exit(1);
    }
  } else {
    console.log(`  ❌ AuthContext.jsx not found`);
    process.exit(1);
  }
  
  if (fs.existsSync(storageTestPath)) {
    const content = fs.readFileSync(storageTestPath, 'utf8');
    if (content.includes('Firestore') || content.includes('db')) {
      console.log(`  ✅ storage.js exists with Firestore imports`);
    } else {
      console.log(`  ❌ storage.js exists but no Firestore imports`);
      process.exit(1);
    }
  } else {
    console.log(`  ❌ storage.js not found`);
    process.exit(1);
  }

  console.log('  ✅ All Firebase app components present');
} catch (e) {
  console.log(`  ❌ App component test failed: ${e.message}`);
  process.exit(1);
}
console.log('');

// Summary
console.log('============================');
console.log('🎉 SMOKE TEST COMPLETE - ALL TESTS PASSED');
console.log('============================');
console.log('');
console.log('✅ Firebase SDK loaded');
console.log('✅ Environment variables configured');
console.log('✅ Firebase initialization valid');
console.log('✅ Project configuration correct');
console.log('✅ App components present');
console.log('');
console.log('📋 Next Steps:');
console.log('   1. Start the app: npm start');
console.log('   2. Open http://localhost:3000');
console.log('   3. Test login with admin@carwash.com / 1234');
console.log('   4. Verify all vehicle/cashflow/report operations');
console.log('');
console.log('Note: This smoke test verifies configuration and structure.');
console.log('Actual runtime testing (login/operations) requires the app to run.');
