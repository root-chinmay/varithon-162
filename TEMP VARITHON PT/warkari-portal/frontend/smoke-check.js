const fs = require('fs');
const vm = require('vm');

const storage = {};
const session = {};
const documentStub = {
  addEventListener() {},
  querySelectorAll() { return []; },
  getElementById() { return null; },
  querySelector() { return null; }
};

const context = {
  console,
  window: { location: { href: 'http://localhost/login.html' } },
  document: documentStub,
  localStorage: {
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null;
    },
    setItem(k, v) {
      storage[k] = String(v);
    },
    removeItem(k) {
      delete storage[k];
    }
  },
  sessionStorage: {
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(session, k) ? session[k] : null;
    },
    setItem(k, v) {
      session[k] = String(v);
    },
    removeItem(k) {
      delete session[k];
    }
  },
  setTimeout,
  clearTimeout,
  alert() {}
};

vm.createContext(context);
vm.runInContext(fs.readFileSync('./login-script.js', 'utf8'), context);

const sampleRoles = [
  { role: 'family', id: 'FAM-1001', email: 'family@example.com', phone: '1234567890', pin: '1234', name: 'Family User' },
  { role: 'vendor', id: 'VEN-2001', email: 'vendor@example.com', phone: '9876543210', pin: '4321', name: 'Vendor User' },
  { role: 'police', id: 'POL-3001', email: 'police@example.com', phone: '5555555555', pin: '9999', name: 'Police User' }
];

for (const item of sampleRoles) {
  context.registerUser(item.role, {
    id: item.id,
    name: item.name,
    email: item.email,
    phone: item.phone,
    pin: item.pin,
    role: item.role
  });

  const key = context.getRoleStorageKey ? context.getRoleStorageKey(item.role) : item.role + 'Users';
  const users = JSON.parse(context.localStorage.getItem(key));
  if (!users || !users.length) {
    throw new Error('No data saved for ' + item.role);
  }

  const match = context.findUserByIdAndPin(item.role, item.email, item.pin);
  if (!match || match.email !== item.email) {
    throw new Error('Login lookup failed for ' + item.role);
  }
}

console.log('ROLE_REGISTRATION_SMOKE_TEST: PASS');
console.log('Saved storage keys:', Object.keys(storage).filter((key) => /(Users|users_)/.test(key)).sort().join(', '));
