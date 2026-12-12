# Deploy OC19 LOUNGE: step by step

Run the commands in the VS Code terminal (**Terminal → New Terminal**).

## 1. Open the project

```bash
code "/Users/cisse/Desktop/webdev finale 2"
```

## 2. Push to GitHub

First save the MySQL changes:

```bash
git add -A
```

```bash
git commit -m "Use MySQL"
```

Then push:

```bash
git remote add origin https://github.com/ousseynouc857-dotcom/webdev-finale-project.git
```

```bash
git push -u origin main
```

Sign in to GitHub if asked. A password prompt needs a personal access token.
The repository is public, and older commits contain the email and phone number from the old Contact section.

## 3. Create the online database (TiDB Cloud, free, MySQL-compatible)

1. Sign up at https://tidbcloud.com and create a free **Starter** instance.
2. In its SQL editor, run `CREATE DATABASE oc19_lounge;`
3. Click **Connect**, generate a password, and note the host, port (4000), user and password.
4. Build the URL: `mysql://USER:PASSWORD@HOST:4000/oc19_lounge`

Never write the password in a file that goes to GitHub.

## 4. Deploy on Render (in the browser)

1. Open https://dashboard.render.com, then **New → Blueprint**.
2. Connect **GitHub** and give access to `webdev-finale-project`.
3. Select that repository. Render reads `render.yaml`.
4. Fill in these values:

| Key | Value |
|---|---|
| `DATABASE_URL` | the `mysql://...` URL from step 3 |
| `CLIENT_ORIGIN` | `https://oc19-lounge.onrender.com` |

5. Confirm with the deploy button and wait until both services show **Live**.

## 5. Check that it works

```bash
curl https://oc19-lounge-api.onrender.com/api/health
```

You should see `{"status":"ok"}`. The first request can take about a minute.
Then open the front end, create an account and book a room.

If Render gives you different addresses, change the API address in `render.yaml`
and `CLIENT_ORIGIN` in Render. Then commit and push `render.yaml`.

## 6. Update the README

Replace the "Not deployed yet" line with your two live links, save, then run:

```bash
git add README.md
```

```bash
git commit -m "Add live links"
```

```bash
git push
```

## To run the app on your computer

Start MySQL and create the database once:

```bash
brew services start mysql
```

```bash
mysql -u root -e "CREATE DATABASE oc19_lounge"
```

The copy has no `node_modules`, so run `npm install` once in `server` and in `client`.
See "Run it on your computer" in `README.md`.
