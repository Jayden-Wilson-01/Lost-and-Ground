# Lost & Ground: Back end
## What it does
- **Accounts:** sign up, log in, and reset a forgotten password
- **Products:** lists the product and its price and stock
- **Basket:** each logged-in customer has their own basket
- Not built: checkout, payments and orders

## Before you start
Install these (restart VS Code afterwards):
1. **Node.js** (the LTS version) from nodejs.org
2. **PostgreSQL** (recommended). Set it up using `database/readme.md`

## Set up (one time)
1. Open a terminal in VS Code and run:
   ```
   cd backend
   npm install
   ```
2. In the `backend` folder, make a copy of `.env.example` and name the copy `.env`.
   This file holds your private settings and is never uploaded to GitHub.
3. Fill in `.env`:
   - `DATABASE_URL`: remove the `#` at the start of the line and put in your
     PostgreSQL password. If your password has symbols like `&` or `@`, ask
     for help. They need special encoding.
     Leave the line out to try the site with the built-in test database instead
     
   - `JWT_SECRET`: a long random string that keeps logins secure. Create one by running:
     ```
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
     and paste the result after `JWT_SECRET=`. Never share it.

## Run it
```
npm run dev
```
You should see `LostGround API listening on :3000`. Keep this terminal open
while using the site. Press `Ctrl + C` to stop it.

**Terminal 2: website**
Open a new terminal in the main project folder (not `backend`) and run:
```
npx http-server -p 5500 -c-1
```

## Quick check
In a second terminal:
```
Invoke-RestMethod http://localhost:3000/api/products
```
You should see the coffee scrub product.

## Good to know
- **Locked out?** Five wrong passwords lock an account for 15 minutes.
  "Forgotten password?" unlocks it straight away.
- **No real emails yet.** The password reset link is printed in the back end's
  terminal instead of being emailed. Copy it from there.
- **Never upload `.env`** to GitHub. It contains your passwords.

## Something not working?
- *"Can't reach the shop server"*: the back end isn't running, or the website is
  open at an address other than `127.0.0.1:5500` or `localhost:5500`.
- *"Password authentication failed"*: check the password in `DATABASE_URL`.
- The first line printed when it starts says which database it is using.