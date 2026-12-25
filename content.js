// Every query here is run for real by test.mjs.
// watch: [query so far, note]. fill: {{right|wrong}} makes a gap. lines: [line of SQL, note].
export const STEPS = ['watch', 'fill', 'order', 'alone'];
export const SQL_SKILLS = [
{ id: 'where', name: 'WHERE', idea: 'Keep only the rows you want',
  q: 'Which rides on bike 1 were longer than 20 km?',
  watch: [
    ['SELECT *\nFROM rides', 'Start with the whole table. The * means every column.'],
    ['SELECT ride_id, km\nFROM rides', 'Name the columns you want. The rows stay, the other columns go.'],
    ['SELECT ride_id, km\nFROM rides\nWHERE km > 20', 'WHERE tests every row and keeps the ones that pass.'],
    ['SELECT ride_id, km\nFROM rides\nWHERE km > 20\n  AND bike_id = 1', 'AND adds a second test. A row has to pass both.']],
  fill: { q: 'Show the name and city of every rider in Bangkok.',
    code: "SELECT name, {{city|km}}\nFROM {{riders|rides}}\nWHERE city {{=|>}} 'Bangkok'",
    why: 'Names and cities live in riders. Text goes in single quotes, and = means an exact match.' },
  order: { q: 'Show the model and price of bikes that cost under 20.',
    lines: [['SELECT model, price', 'The columns you want to see.'], ['FROM bikes', 'The table they live in.'], ['WHERE price < 20', 'The test each bike has to pass.']] },
  alone: [
    { q: 'Show the name of every rider on the year plan.', lines: [['SELECT name', 'Only the name is asked for.'], ['FROM riders', 'Plans are stored with riders.'], ["WHERE plan = 'year'", 'Text needs single quotes.']] },
    { q: 'Show the ride_id and km of rides shorter than 15 km.', lines: [['SELECT ride_id, km', 'Two columns, in the order asked.'], ['FROM rides', 'One row per ride.'], ['WHERE km < 15', 'Shorter than means <, so exactly 15 is left out.']] },
    { q: 'Show the model of every road bike that costs more than 15.', lines: [['SELECT model', 'Only the model is asked for.'], ['FROM bikes', 'One row per bike.'], ["WHERE kind = 'road'", 'First test: the kind of bike.'], ['  AND price > 15', 'Second test. Both must be true.']] }] },

{ id: 'order', name: 'ORDER BY', idea: 'Sort rows and take the top few',
  q: 'What were the 3 longest rides?',
  watch: [
    ['SELECT ride_id, km\nFROM rides', 'All the rides, in no order you can rely on.'],
    ['SELECT ride_id, km\nFROM rides\nORDER BY km', 'ORDER BY sorts the rows. Smallest comes first unless you say otherwise.'],
    ['SELECT ride_id, km\nFROM rides\nORDER BY km DESC', 'DESC means descending, so the longest ride is now on top.'],
    ['SELECT ride_id, km\nFROM rides\nORDER BY km DESC\nLIMIT 3', 'LIMIT keeps the first 3 rows and drops the rest.']],
  fill: { q: 'Show the model and price of the 2 cheapest bikes, cheapest first.',
    code: 'SELECT model, price\nFROM bikes\nORDER BY {{price|model}} {{ASC|DESC}}\nLIMIT {{2|5}}',
    why: 'Cheapest first means sorting by price going up, which is ASC. LIMIT then takes the top 2.' },
  order: { q: 'Show the ride_id and km of the 5 shortest rides, shortest first.',
    lines: [['SELECT ride_id, km', 'The columns to show.'], ['FROM rides', 'The table.'], ['ORDER BY km', 'Going up is the default, so shortest is first.'], ['LIMIT 5', 'Always last: cut the sorted list.']] },
  alone: [
    { q: 'Show the ride_id and km of the 4 longest rides, longest first.', ordered: 1, lines: [['SELECT ride_id, km', 'The columns to show.'], ['FROM rides', 'One row per ride.'], ['ORDER BY km DESC', 'Longest first means going down.'], ['LIMIT 4', 'Keep the top 4.']] },
    { q: 'Show the model and price of every bike, most expensive first.', ordered: 1, lines: [['SELECT model, price', 'The columns to show.'], ['FROM bikes', 'One row per bike.'], ['ORDER BY price DESC', 'Most expensive first. No LIMIT, because every bike is wanted.']] },
    { q: 'Show the ride_id and km of the 2 longest rides on bike 1, longest first.', ordered: 1, lines: [['SELECT ride_id, km', 'The columns to show.'], ['FROM rides', 'One row per ride.'], ['WHERE bike_id = 1', 'Filter first. WHERE goes before ORDER BY.'], ['ORDER BY km DESC', 'Longest first.'], ['LIMIT 2', 'Keep the top 2.']] }] },

{ id: 'count', name: 'COUNT and SUM', idea: 'Squash many rows into one number',
  q: 'How many rides were there, and how far in total?',
  watch: [
    ['SELECT km\nFROM rides', 'One row per ride.'],
    ['SELECT COUNT(*)\nFROM rides', 'COUNT(*) counts the rows. The whole table becomes one row.'],
    ['SELECT COUNT(*), SUM(km)\nFROM rides', 'SUM adds up a column.'],
    ['SELECT COUNT(*), SUM(km), AVG(km), MIN(km), MAX(km)\nFROM rides', 'AVG, MIN and MAX work the same way. Still one row.']],
  fill: { q: 'Show the longest ride and the average ride, in that order.',
    code: 'SELECT {{MAX|MIN}}(km), {{AVG|SUM}}(km)\nFROM {{rides|riders}}',
    why: 'MAX finds the biggest value. AVG adds everything up and divides by how many there are.' },
  order: { q: 'How many riders live in Delhi?',
    lines: [['SELECT COUNT(*)', 'Count rows instead of showing them.'], ['FROM riders', 'One row per rider.'], ["WHERE city = 'Delhi'", 'WHERE runs first, so only Delhi riders get counted.']] },
  alone: [
    { q: 'What is the total km of all rides?', lines: [['SELECT SUM(km)', 'Total means add up.'], ['FROM rides', 'Distances are stored with rides.']] },
    { q: 'How many rides were longer than 30 km?', lines: [['SELECT COUNT(*)', 'How many means count the rows.'], ['FROM rides', 'One row per ride.'], ['WHERE km > 30', 'Filter first, then count what is left.']] },
    { q: 'Show the cheapest price and the most expensive price of all bikes, in one row.', lines: [['SELECT MIN(price), MAX(price)', 'Two summaries side by side, in the order asked.'], ['FROM bikes', 'Prices are stored with bikes.']] }] },

{ id: 'group', name: 'GROUP BY', idea: 'One answer for each group',
  q: 'How many rides, and how many km, did each bike do?',
  watch: [
    ['SELECT bike_id, km\nFROM rides\nORDER BY bike_id', 'Here are the rides sorted by bike. You can already see the piles.'],
    ['SELECT bike_id, COUNT(*)\nFROM rides\nGROUP BY bike_id', 'GROUP BY makes one pile per bike. Each pile becomes one row.'],
    ['SELECT bike_id, COUNT(*), SUM(km)\nFROM rides\nGROUP BY bike_id', 'Any summary works on each pile, side by side.']],
  fill: { q: 'Show each city and how many riders live there.',
    code: 'SELECT city, {{COUNT|SUM}}(*)\nFROM riders\n{{GROUP BY|ORDER BY}} {{city|name}}',
    why: '"Each city" tells you what to group by. Whatever comes after "each" is usually the answer.' },
  order: { q: 'Show each rider_id and their total km.',
    lines: [['SELECT rider_id, SUM(km)', 'The group, then its summary.'], ['FROM rides', 'Distances are stored with rides.'], ['GROUP BY rider_id', 'One pile per rider.']] },
  alone: [
    { q: 'For each bike_id, show the bike_id and its longest ride in km.', lines: [['SELECT bike_id, MAX(km)', 'The group, then the longest in it.'], ['FROM rides', 'One row per ride.'], ['GROUP BY bike_id', '"For each bike_id" becomes the group.']] },
    { q: 'For each kind of bike, show the kind and the average price.', lines: [['SELECT kind, AVG(price)', 'The group, then its average.'], ['FROM bikes', 'One row per bike.'], ['GROUP BY kind', 'One pile per kind.']] },
    { q: 'For each rider_id, show the rider_id and how many rides they did over 20 km. Leave out riders with none.', lines: [['SELECT rider_id, COUNT(*)', 'The group, then how many rows it has.'], ['FROM rides', 'One row per ride.'], ['WHERE km > 20', 'Throw out short rides before making piles.'], ['GROUP BY rider_id', 'One pile per rider.']] }] },

{ id: 'having', name: 'HAVING', idea: 'Filter groups, not rows',
  q: 'Which riders rode more than 100 km in total?',
  watch: [
    ['SELECT rider_id, SUM(km)\nFROM rides\nGROUP BY rider_id', 'First get the total for each rider.'],
    ['SELECT rider_id, SUM(km)\nFROM rides\nGROUP BY rider_id\nHAVING SUM(km) > 100', 'HAVING tests each group after it is added up. WHERE can’t do this, because it runs before the groups exist.']],
  fill: { q: 'Show the bike_id and number of rides for bikes with more than 5 rides.',
    code: 'SELECT bike_id, COUNT(*)\nFROM rides\nGROUP BY {{bike_id|ride_id}}\n{{HAVING|WHERE}} {{COUNT(*)|km}} > 5',
    why: 'The number of rides only exists once the rows are grouped, so the test goes in HAVING.' },
  order: { q: 'Show each city with at least 3 riders, and how many it has.',
    lines: [['SELECT city, COUNT(*)', 'The group and its size.'], ['FROM riders', 'One row per rider.'], ['GROUP BY city', 'One pile per city.'], ['HAVING COUNT(*) >= 3', 'At least 3 means 3 counts too.']] },
  alone: [
    { q: 'Show the rider_id and number of rides for riders with at least 4 rides.', lines: [['SELECT rider_id, COUNT(*)', 'The group and its size.'], ['FROM rides', 'One row per ride.'], ['GROUP BY rider_id', 'One pile per rider.'], ['HAVING COUNT(*) >= 4', 'Test the size of the pile. At least means >=.']] },
    { q: 'Show the bike_id and longest ride for bikes whose longest ride is over 50 km.', lines: [['SELECT bike_id, MAX(km)', 'The group and its longest ride.'], ['FROM rides', 'One row per ride.'], ['GROUP BY bike_id', 'One pile per bike.'], ['HAVING MAX(km) > 50', 'Test the longest ride of each pile.']] },
    { q: 'Counting only rides over 10 km, show the rider_id and total km for riders whose total is over 90.', lines: [['SELECT rider_id, SUM(km)', 'The group and its total.'], ['FROM rides', 'One row per ride.'], ['WHERE km > 10', 'This is about single rides, so it goes in WHERE.'], ['GROUP BY rider_id', 'One pile per rider.'], ['HAVING SUM(km) > 90', 'This is about the total, so it goes in HAVING.']] }] },

{ id: 'case', name: 'CASE', idea: 'If this, then that, inside a query',
  q: 'How many rides were long, meaning 30 km or more?',
  watch: [
    ['SELECT ride_id, km\nFROM rides', 'Plain distances. Nobody has said which ones are long.'],
    ["SELECT ride_id, km,\n  CASE WHEN km >= 30 THEN 'long'\n       ELSE 'short' END AS size\nFROM rides", 'CASE looks at each row and picks a value. END closes it, and AS names the new column.'],
    ['SELECT ride_id, km,\n  CASE WHEN km >= 30 THEN 1\n       ELSE 0 END AS is_long\nFROM rides', 'Now use 1 and 0 in place of words.'],
    ['SELECT\n  SUM(CASE WHEN km >= 30 THEN 1\n       ELSE 0 END) AS long_rides\nFROM rides', 'Add up the 1s and you have counted the long rides. This trick comes up all the time.']],
  fill: { q: "Show each bike's model, and 'cheap' if the price is under 20 or 'pricey' if not.",
    code: "SELECT model,\n  CASE {{WHEN|WHERE}} price < 20 {{THEN|AND}} 'cheap'\n       {{ELSE|OR}} 'pricey' END\nFROM bikes",
    why: 'Read it aloud: when the price is under 20 then cheap, else pricey, end.' },
  order: { q: "Show each ride_id with 'long' for 40 km or more, 'medium' for 20 km or more, and 'short' for the rest.",
    lines: [['SELECT ride_id,', 'Start with the ride.'], ["  CASE WHEN km >= 40 THEN 'long'", 'Checked first. The first match wins.'], ["       WHEN km >= 20 THEN 'medium'", 'Only reached if the ride was under 40.'], ["       ELSE 'short' END", 'Everything left over, then close it.'], ['FROM rides', 'The table.']] },
  alone: [
    { q: "Show each ride_id, and 'far' if it was 25 km or more or 'near' if not.", lines: [['SELECT ride_id,', 'The ride, then a comma.'], ["  CASE WHEN km >= 25 THEN 'far'", '25 or more includes 25, so >=.'], ["       ELSE 'near' END", 'Everything else, then close it.'], ['FROM rides', 'One row per ride.']] },
    { q: "Show each bike's model, and 'fast' if it is a road bike or 'slow' if not.", lines: [['SELECT model,', 'The model, then a comma.'], ["  CASE WHEN kind = 'road' THEN 'fast'", 'The test can be about text too.'], ["       ELSE 'slow' END", 'Everything else, then close it.'], ['FROM bikes', 'One row per bike.']] },
    { q: 'For each bike_id, show the bike_id, its number of rides, and how many of those were 30 km or more.', lines: [['SELECT bike_id, COUNT(*),', 'The group and all its rides.'], ['  SUM(CASE WHEN km >= 30 THEN 1', 'A long ride adds 1.'], ['      ELSE 0 END)', 'A short ride adds 0.'], ['FROM rides', 'One row per ride.'], ['GROUP BY bike_id', 'One pile per bike.']] }] },

{ id: 'join', name: 'JOIN', idea: 'Match up rows from two tables',
  q: 'Who took each ride?',
  watch: [
    ['SELECT ride_id, rider_id, km\nFROM rides', 'A ride only stores the rider’s number. The name is in another table.'],
    ['SELECT *\nFROM rides\nJOIN riders ON rides.rider_id = riders.rider_id', 'JOIN lines up each ride with the rider who has the same number. ON says how to match.'],
    ['SELECT rides.ride_id, riders.name, rides.km\nFROM rides\nJOIN riders ON rides.rider_id = riders.rider_id', 'Now pick columns from either side. The table name in front says which one you mean.']],
  fill: { q: "Show each ride_id and the model of the bike used.",
    code: 'SELECT rides.ride_id, {{bikes.model|riders.name}}\nFROM rides\n{{JOIN|GROUP BY}} bikes ON rides.bike_id = {{bikes.bike_id|riders.rider_id}}',
    why: 'Both tables have bike_id, so that is what links them.' },
  order: { q: "Show the rider's name and km for rides over 40 km.",
    lines: [['SELECT riders.name, rides.km', 'One column from each table.'], ['FROM rides', 'Start from the rides.'], ['JOIN riders ON rides.rider_id = riders.rider_id', 'Bring in the matching rider.'], ['WHERE rides.km > 40', 'Filter after the tables are matched.']] },
  alone: [
    { q: "For each rider, show their name and total km. Leave out riders with no rides.", lines: [['SELECT riders.name, SUM(rides.km)', 'The name from one table, distance from the other.'], ['FROM rides', 'Start from the rides.'], ['JOIN riders ON rides.rider_id = riders.rider_id', 'Match each ride to its rider.'], ['GROUP BY riders.name', 'One pile per name.']] },
    { q: 'Show the ride_id and bike model for rides under 12 km.', lines: [['SELECT rides.ride_id, bikes.model', 'One column from each table.'], ['FROM rides', 'Start from the rides.'], ['JOIN bikes ON rides.bike_id = bikes.bike_id', 'Match each ride to its bike.'], ['WHERE rides.km < 12', 'Keep the short ones.']] },
    { q: 'For each kind of bike, show the kind and how many rides it did. Leave out kinds with no rides.', lines: [['SELECT bikes.kind, COUNT(*)', 'The group and how many rides fell in it.'], ['FROM rides', 'We are counting rides, so start here.'], ['JOIN bikes ON rides.bike_id = bikes.bike_id', 'The kind is stored with bikes.'], ['GROUP BY bikes.kind', 'One pile per kind.']] }] },

{ id: 'left', name: 'LEFT JOIN', idea: 'Find what is missing',
  q: 'Which riders have never taken a ride?',
  watch: [
    ['SELECT riders.name, rides.ride_id\nFROM riders\nJOIN rides ON riders.rider_id = rides.rider_id', 'A plain JOIN only keeps matches. Riders with no rides vanish without a warning.'],
    ['SELECT riders.name, rides.ride_id\nFROM riders\nLEFT JOIN rides ON riders.rider_id = rides.rider_id', 'LEFT JOIN keeps every row from the first table. Scroll down: where nothing matched, you get NULL, which means empty.'],
    ['SELECT riders.name\nFROM riders\nLEFT JOIN rides ON riders.rider_id = rides.rider_id\nWHERE rides.ride_id IS NULL', 'Keep only the empty ones. Use IS NULL, because = NULL never matches anything.']],
  fill: { q: 'Show the model of every bike that has never been ridden.',
    code: 'SELECT bikes.model\nFROM {{bikes|rides}}\n{{LEFT JOIN|JOIN}} rides ON bikes.bike_id = rides.bike_id\nWHERE rides.ride_id {{IS NULL|= NULL}}',
    why: 'Start from bikes, since that is the list you want to keep whole. The unridden ones have an empty ride_id.' },
  order: { q: "Show every rider's name and number of rides, with 0 for riders who have none.",
    lines: [['SELECT riders.name, COUNT(rides.ride_id)', 'Counting ride_id skips the empty ones, so you get 0. COUNT(*) would say 1.'], ['FROM riders', 'The list to keep whole.'], ['LEFT JOIN rides ON riders.rider_id = rides.rider_id', 'Add rides where there are any.'], ['GROUP BY riders.name', 'One pile per rider.']] },
  alone: [
    { q: 'Show the name of every rider who has never taken a ride.', lines: [['SELECT riders.name', 'Only the name is asked for.'], ['FROM riders', 'The list to keep whole.'], ['LEFT JOIN rides ON riders.rider_id = rides.rider_id', 'Riders with no rides get NULLs.'], ['WHERE rides.ride_id IS NULL', 'Keep only those.']] },
    { q: "Show every bike's model and number of rides, with 0 for bikes never ridden.", lines: [['SELECT bikes.model, COUNT(rides.ride_id)', 'Count ride_id, not *, so an empty match counts as 0.'], ['FROM bikes', 'The list to keep whole.'], ['LEFT JOIN rides ON bikes.bike_id = rides.bike_id', 'Add rides where there are any.'], ['GROUP BY bikes.model', 'One pile per model.']] },
    { q: "Show every rider's name and their longest ride in km. Riders with no rides should still be listed.", lines: [['SELECT riders.name, MAX(rides.km)', 'With no rides, MAX gives NULL.'], ['FROM riders', 'The list to keep whole.'], ['LEFT JOIN rides ON riders.rider_id = rides.rider_id', 'Keep riders even with no match.'], ['GROUP BY riders.name', 'One pile per rider.']] }] },

{ id: 'with', name: 'WITH', idea: 'Build an answer in two steps',
  q: 'Which riders rode more than the average rider?',
  watch: [
    ['SELECT rider_id, SUM(km) AS total\nFROM rides\nGROUP BY rider_id', 'Step one: the total for each rider. AS names the column so we can use it later.'],
    ['WITH totals AS (\n  SELECT rider_id, SUM(km) AS total\n  FROM rides\n  GROUP BY rider_id\n)\nSELECT *\nFROM totals', 'WITH saves that result under a name. Now totals works like any other table.'],
    ['WITH totals AS (\n  SELECT rider_id, SUM(km) AS total\n  FROM rides\n  GROUP BY rider_id\n)\nSELECT AVG(total)\nFROM totals', 'Step two can summarise step one. This is the average rider.'],
    ['WITH totals AS (\n  SELECT rider_id, SUM(km) AS total\n  FROM rides\n  GROUP BY rider_id\n)\nSELECT rider_id, total\nFROM totals\nWHERE total > (SELECT AVG(total) FROM totals)', 'A query in brackets can stand in for a number. Keep riders above it.']],
  fill: { q: 'What is the highest number of rides any one bike has done?',
    code: '{{WITH|FROM}} counts {{AS|IN}} (\n  SELECT bike_id, COUNT(*) AS n\n  FROM rides\n  GROUP BY bike_id\n)\nSELECT {{MAX(n)|SUM(n)}}\nFROM counts',
    why: 'First count rides per bike and call it counts. Then take the biggest n from it.' },
  order: { q: 'On average, how many rides did each rider take? Only include riders who rode.',
    lines: [['WITH counts AS (', 'Name the first step.'], ['  SELECT rider_id, COUNT(*) AS n', 'Rides per rider, called n.'], ['  FROM rides', 'Only riders with rides are in here.'], ['  GROUP BY rider_id', 'One pile per rider.'], [')', 'Close step one.'], ['SELECT AVG(n)', 'Step two: average those counts.'], ['FROM counts', 'Read from the named step.']] },
  alone: [
    { q: 'What is the highest total km any one bike has done? Show just that number.', lines: [['WITH totals AS (', 'Name the first step.'], ['  SELECT bike_id, SUM(km) AS total', 'Total per bike.'], ['  FROM rides', 'One row per ride.'], ['  GROUP BY bike_id', 'One pile per bike.'], [')', 'Close step one.'], ['SELECT MAX(total)', 'The biggest total.'], ['FROM totals', 'Read from the named step.']] },
    { q: 'Show the rider_id and total km of riders whose total is above the average rider total.', lines: [['WITH totals AS (', 'Name the first step.'], ['  SELECT rider_id, SUM(km) AS total', 'Total per rider.'], ['  FROM rides', 'One row per ride.'], ['  GROUP BY rider_id', 'One pile per rider.'], [')', 'Close step one.'], ['SELECT rider_id, total', 'What to show.'], ['FROM totals', 'Read from the named step.'], ['WHERE total > (SELECT AVG(total) FROM totals)', 'Compare each total with the average total.']] },
    { q: 'What is the average total km per rider? Only include riders who rode.', lines: [['WITH totals AS (', 'Name the first step.'], ['  SELECT rider_id, SUM(km) AS total', 'Total per rider.'], ['  FROM rides', 'One row per ride.'], ['  GROUP BY rider_id', 'One pile per rider.'], [')', 'Close step one.'], ['SELECT AVG(total)', 'Average the totals, not the single rides.'], ['FROM totals', 'Read from the named step.']] }] },

{ id: 'window', name: 'ROW_NUMBER', idea: 'The best few in every group',
  q: 'What was each rider’s longest ride?',
  watch: [
    ['SELECT rider_id, ride_id, km\nFROM rides\nORDER BY rider_id, km DESC', 'We want the top row of each rider. LIMIT 1 would give just one row for everybody.'],
    ['SELECT rider_id, ride_id, km,\n  ROW_NUMBER() OVER (\n    PARTITION BY rider_id\n    ORDER BY km DESC\n  ) AS place\nFROM rides', 'ROW_NUMBER hands out 1, 2, 3. PARTITION BY starts again at 1 for each rider. No rows are squashed.'],
    ['WITH ranked AS (\n  SELECT rider_id, ride_id, km,\n    ROW_NUMBER() OVER (\n      PARTITION BY rider_id\n      ORDER BY km DESC\n    ) AS place\n  FROM rides\n)\nSELECT rider_id, ride_id, km\nFROM ranked\nWHERE place = 1', 'Save that as a step, then keep place 1. WHERE can’t see place in the same query, so it needs WITH.']],
  fill: { q: 'Show each bike_id with the ride_id and km of its shortest ride.',
    code: 'WITH ranked AS (\n  SELECT bike_id, ride_id, km,\n    ROW_NUMBER() OVER (\n      {{PARTITION BY|GROUP BY}} bike_id\n      ORDER BY {{km ASC|km DESC}}\n    ) AS place\n  FROM rides\n)\nSELECT bike_id, ride_id, km\nFROM ranked\nWHERE {{place = 1|place = 3}}',
    why: 'Number the rides of each bike from shortest up, then keep number 1.' },
  order: { q: 'Show each rider_id with the km of their 2 longest rides.',
    lines: [['WITH ranked AS (', 'Name the first step.'], ['  SELECT rider_id, km, ROW_NUMBER() OVER (', 'Hand out numbers.'], ['    PARTITION BY rider_id', 'Start again for each rider.'], ['    ORDER BY km DESC', 'Longest gets number 1.'], ['  ) AS place FROM rides', 'Call the number place.'], [')', 'Close step one.'], ['SELECT rider_id, km', 'What to show.'], ['FROM ranked', 'Read from the named step.'], ['WHERE place <= 2', 'Keep numbers 1 and 2.']] },
  alone: [
    { q: 'For each bike_id, show the bike_id, ride_id and km of its longest ride.', lines: [['WITH ranked AS (', 'Name the first step.'], ['  SELECT bike_id, ride_id, km,', 'Carry along what you will show.'], ['    ROW_NUMBER() OVER (', 'Hand out numbers.'], ['      PARTITION BY bike_id', 'Start again for each bike.'], ['      ORDER BY km DESC', 'Longest gets number 1.'], ['    ) AS place', 'Name the number.'], ['  FROM rides', 'One row per ride.'], [')', 'Close step one.'], ['SELECT bike_id, ride_id, km', 'What to show.'], ['FROM ranked', 'Read from the named step.'], ['WHERE place = 1', 'Keep the top one.']] },
    { q: 'For each kind of bike, show the kind, model and price of the most expensive one.', lines: [['WITH ranked AS (', 'Name the first step.'], ['  SELECT kind, model, price,', 'Carry along what you will show.'], ['    ROW_NUMBER() OVER (', 'Hand out numbers.'], ['      PARTITION BY kind', 'Start again for each kind.'], ['      ORDER BY price DESC', 'Most expensive gets number 1.'], ['    ) AS place', 'Name the number.'], ['  FROM bikes', 'One row per bike.'], [')', 'Close step one.'], ['SELECT kind, model, price', 'What to show.'], ['FROM ranked', 'Read from the named step.'], ['WHERE place = 1', 'Keep the top one.']] },
    { q: 'For each rider_id, show the rider_id and km of their 2 shortest rides.', lines: [['WITH ranked AS (', 'Name the first step.'], ['  SELECT rider_id, km,', 'Carry along what you will show.'], ['    ROW_NUMBER() OVER (', 'Hand out numbers.'], ['      PARTITION BY rider_id', 'Start again for each rider.'], ['      ORDER BY km', 'Shortest gets number 1.'], ['    ) AS place', 'Name the number.'], ['  FROM rides', 'One row per ride.'], [')', 'Close step one.'], ['SELECT rider_id, km', 'What to show.'], ['FROM ranked', 'Read from the named step.'], ['WHERE place <= 2', 'Keep numbers 1 and 2.']] }] }
];
export const codeOf = x => x.lines.map(l => l[0]).join('\n');
export const fillAnswer = s => s.replace(/\{\{(.+?)\|(.+?)\}\}/g, '$1');
export const HOLE = /\{\{(.+?)\|(.+?)\}\}/;
