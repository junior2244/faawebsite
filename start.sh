
echo "Starting Discord bot..."
node src/backend/bot.js &
BOT_PID=$!


echo "Starting web server..."
node src/backend/server.js


kill $BOT_PID