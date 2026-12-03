# Lost & Ground: Database

The database is where the shop's information lives: users, products,
baskets and orders. We use **PostgreSQL**.

## Files

`schema.sql` - The structure: the tables and what each one holds |
`seed.sql` - Fake sample data (test users, one product) so there is something to see |
`migrations/` - Small updates to the structure. The back end applies these itself when it starts 

## Tables
users - Customer accounts (passwords are stored scrambled, never as plain text) |
products - What we sell, with price and stock |
baskets / basket_items - What each customer currently has in their basket |
orders / order_items - Past orders (not used yet) |
password_reset_tokens - Short-lived links for resetting a forgotten password |

## Set up
1. Install PostgreSQL from postgresql.org. Remember the password you choose
   for the `postgres` user as you will need it for the backend.
2. Open **pgAdmin** (installed with PostgreSQL) and create a new database.
   We suggest the name `LostGroundDB`. Avoid `&` in the name, because it causes
   problems in connection settings.
3. Right-click the new database, choose **Query Tool**, and open and run
   `schema.sql`.
4. Then do the same with `seed.sql` to add the sample data.
5. Put the database name and your password in the `DATABASE_URL` line of
   `backend/.env`. See `backend/Readme.md`.

## Good to know
- All data in `seed.sql` is fake. The sample passwords are placeholders, so
  create your own account on the signup page to log in.
- Running `schema.sql` again on an existing database gives errors. To start
  over, delete the database and create a new one.
- Never share your database password or upload it to GitHub.