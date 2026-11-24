ill do this properly after everything is done.

basic set up guide for now.

1. install
- nodejs 
- postgresql (rest of the install for that is in database readme)

reset after installing nodejs

2. set up back end
- open terminal in vscode and run

#
cd backend
npm install

#

create a file called '.env' and copy '.env.example' into it and fill in the blanks

to start API run 

#
npm run dev
#

it should say 'LostGround API listening on :3000'
test on backend by opening second terminal amd using

#
Invoke-RestMethod http://localhost:3000/api/products
#

if you come across any issues then message me on whatsapp. I swear ill make better readme when its done.