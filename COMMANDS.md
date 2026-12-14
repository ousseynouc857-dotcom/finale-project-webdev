# Commands (use the VS Code terminal: Terminal → New Terminal)

Run one box at a time.

## A. Run the project on my Mac

You need two terminals: one for the back end, one for the front end. Both must stay open.

### First time only

```bash
cd "$HOME/Desktop/webdev finale 2/server" && npm install
```

```bash
cd "$HOME/Desktop/webdev finale 2/client" && npm install
```

The file `server/.env` must contain my MySQL password:
`DATABASE_URL=mysql://root:YOUR_PASSWORD@127.0.0.1:3306/oc19_lounge`
Write the real password only in `server/.env`, never in this file.

### Terminal 1: back end

```bash
brew services start mysql
```

```bash
cd "$HOME/Desktop/webdev finale 2/server" && npm run dev
```

It works when it says: `OC19 LOUNGE API listening at http://localhost:3000`

### Terminal 2: front end (click + to open it)

```bash
cd "$HOME/Desktop/webdev finale 2/client" && npm run dev
```

It works when it shows: `http://localhost:5173`

### Open the website

Go to http://localhost:5173, create an account and book a room.

Stop: press Ctrl + C in each terminal.

### If something is wrong

| Message | What to do |
|---|---|
| Could not load rooms | The back end is not running. Look at Terminal 1. |
| Access denied for user 'root' | The password in `server/.env` is missing or wrong. |
| EADDRINUSE | It is already running in another terminal. |

## B. Deploy

| Part      | Where             |
|-----------|-------------------|
| Front end | Render and Vercel |
| Back end  | Render            |
| Database  | TiDB Cloud        |

### 1. Go to the project

```bash
cd "$HOME/Desktop/webdev finale 2"
```

### 2. Send the code to GitHub (this also deploys on Render)

```bash
git add -A
```

```bash
git commit -m "Update app"
```

```bash
git push
```

"nothing to commit" means GitHub already has the code.

### 3. Deploy the front end on Vercel (Terminal 3)

First run steps A and check that the site works on my Mac.

Skip this if the project is already connected on vercel.com: `git push` deploys it.

```bash
npx vercel login
```

```bash
cd "$HOME/Desktop/webdev finale 2/client" && npx vercel --prod
```

First time: set up = y, link existing project = n, folder = ./ , change settings = n.

### 4. Check

```bash
curl https://oc19-lounge-api.onrender.com/api/health
```

Expected: `{"status":"ok"}`

- Front end on Render: https://oc19-lounge.onrender.com
- Front end on Vercel: the address printed in step 3

The first load can take a minute (the free server sleeps).

## C. See the bookings on my Mac

```bash
mysql -u root -p oc19_lounge -e "SELECT * FROM bookings;"
```
