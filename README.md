# Wahid Auto Rent

The rental app of Wahid Auto (Bazoul, Taher, Jijel): contracts, returns, cars, customers and stats.
English and Arabic, made for the phone first, installable as an app (PWA).

## What it does
- **Today**: late returns first (call or WhatsApp in one tap, with a ready Arabic reminder), cars coming back today and tomorrow,
  cars that went out today, bookings for the next 3 days, money still owed, insurance / inspection / oil change reminders,
  and a key board showing where every car is.
- **Contracts**: pick a car (busy cars are blocked for the chosen days), find or create the customer, pick the days on a calendar.
  The pickup time is the time you save unless you change it. Daily rate defaults to the value in Settings (8,000 DA).
  Km, fuel (8 bars) and body damage are noted at check-out, then the contract prints in two copies (customer and agency).
- **Return**: km, fuel and new damage. Extra km (over the daily limit), late days (over the free hours) and missing fuel bars
  are calculated and can be changed by hand. Payments and money still owed are tracked.
- **Full control**: undo a return, extend, edit anything, cancel and restore, delete a cancelled contract.
  Every change is written in the contract's history.
- **Cars**: papers and service dates, photos, damage drawing, costs (oil, repairs, tyres...), and each car's numbers.
- **Customers**: history, total spent, money owed, private ID photo, blacklist, and merging duplicates.
- **Stats**: earned, costs and profit per month and per car, days rented, how busy the fleet is, averages since each car joined.
  A long rental is spread over the months it ran.

## Rules (Settings)
Daily rate, km per day, price per extra km, price per fuel bar, free late hours. They are printed on every contract.

## Tech
Vite + React 19, plain CSS (src/index.css), Supabase. No login (by choice).
Database changes live in `supabase/migrations/` and only add things. Never run `schema.sql`.

```
npm install
npm run dev
```
