#!/bin/bash

echo "🔒 Starting Secure Tunnel Client..."
echo ""
echo "Opening Secure Tunnel Client in your default browser..."
echo ""

# Detect the operating system and open the appropriate browser
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    open index.html
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    xdg-open index.html
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
    # Windows (Git Bash)
    start index.html
else
    echo "Please open index.html in your web browser"
fi

echo ""
echo "✅ Secure Tunnel Client launched!"
echo ""
echo "Instructions:"
echo "1. Get a tunnel ID from the admin who created the secure tunnel"
echo "2. Enter the tunnel ID and your name"
echo "3. Click 'Connect to Tunnel'"
echo "4. Start sharing files securely!"
echo ""
read -p "Press Enter to continue..."
