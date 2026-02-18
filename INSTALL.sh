#!/bin/bash

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║         SONDE SDK - Installation & Build Script               ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 16+ first."
    exit 1
fi

echo "✅ Node.js found: $(node --version)"
echo "✅ NPM found: $(npm --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed"
else
    echo "❌ Dependency installation failed"
    exit 1
fi

# Build TypeScript
echo ""
echo "🔨 Building TypeScript..."
npx tsc

if [ $? -eq 0 ]; then
    echo "✅ TypeScript build complete"
else
    echo "❌ TypeScript build failed"
    exit 1
fi

# Check Android
echo ""
if [ -d "android" ]; then
    echo "🤖 Android module found"
    if command -v gradle &> /dev/null || [ -f "android/gradlew" ]; then
        echo "   To build Android module, run:"
        echo "   cd android && ./gradlew assembleRelease"
    fi
fi

echo ""
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║                   ✅ Installation Complete!                    ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "🚀 Quick Start:"
echo "   node examples/basic-usage.js"
echo ""
echo "📖 Documentation:"
echo "   cat README.md"
echo ""
echo "🔧 Available Commands:"
echo "   npm run dev        - Start development server"
echo "   npm run build:ts   - Build TypeScript"
echo "   npm test           - Run tests"
echo ""

