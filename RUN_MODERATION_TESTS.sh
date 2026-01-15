#!/bin/bash

# Content Moderation Test Runner
# This script installs dependencies and runs tests

echo "🚀 =============================================="
echo "🚀 FREE Content Moderation Setup & Test"
echo "🚀 =============================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found"
    echo "Please run this script from the project root directory"
    exit 1
fi

# Navigate to API directory
echo "📁 Navigating to API directory..."
cd apps/api || { echo "❌ apps/api directory not found"; exit 1; }

# Check Node.js version
echo ""
echo "🔍 Checking Node.js version..."
NODE_VERSION=$(node --version)
echo "Node.js version: $NODE_VERSION"

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "Please install Node.js 14+ from https://nodejs.org/"
    exit 1
fi

# Check FFmpeg installation
echo ""
echo "🔍 Checking FFmpeg installation..."
if command -v ffmpeg &> /dev/null; then
    echo "✅ FFmpeg is installed"
    ffmpeg -version | head -n 1
else
    echo "⚠️  FFmpeg is NOT installed"
    echo "Video moderation will not work without FFmpeg"
    echo ""
    echo "To install FFmpeg:"
    echo "  macOS: brew install ffmpeg"
    echo "  Ubuntu: sudo apt-get install ffmpeg"
    echo "  Windows: Download from https://ffmpeg.org/download.html"
    echo ""
    read -p "Continue without FFmpeg? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Check if .env exists
echo ""
echo "🔍 Checking environment variables..."
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found"
    echo "Creating .env file..."
    touch .env
    echo "# OpenAI API Key (FREE - for text moderation)" >> .env
    echo "OPENAI_API_KEY=your-openai-api-key-here" >> .env
    echo ""
    echo "📝 Please edit apps/api/.env and add your OpenAI API key"
    echo "Get a FREE key at: https://platform.openai.com/api-keys"
    echo ""
    read -p "Press Enter when you've added your API key..."
fi

# Check if OPENAI_API_KEY is set
if grep -q "your-openai-api-key-here" .env 2>/dev/null; then
    echo "⚠️  OPENAI_API_KEY not configured in .env"
    echo "Text moderation will not work without OpenAI API key"
    echo ""
    echo "Get a FREE key at: https://platform.openai.com/api-keys"
    echo ""
    read -p "Continue without OpenAI API key? Tests may fail. (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Install dependencies
echo ""
echo "📦 Installing required packages..."
echo "This may take a few minutes..."
echo ""

npm install \
  @tensorflow/tfjs-node \
  nsfwjs \
  openai \
  bad-words \
  fluent-ffmpeg \
  sharp \
  axios

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    echo "Try running: cd apps/api && npm install"
    exit 1
fi

echo ""
echo "✅ Dependencies installed successfully"

# Run tests
echo ""
echo "🧪 =============================================="
echo "🧪 Running Moderation Tests"
echo "🧪 =============================================="
echo ""
echo "This will test:"
echo "  - Image moderation (NSFW detection)"
echo "  - Text moderation (hate speech, profanity)"
echo "  - Video moderation (frame extraction + NSFW)"
echo ""

npx ts-node src/listings/test-moderation.ts

TEST_RESULT=$?

echo ""
if [ $TEST_RESULT -eq 0 ]; then
    echo "✅ =============================================="
    echo "✅ All tests passed! Setup complete!"
    echo "✅ =============================================="
    echo ""
    echo "🎉 Your FREE content moderation system is ready!"
    echo ""
    echo "Next steps:"
    echo "1. Integrate into your listings service"
    echo "2. Test with real listings"
    echo "3. Monitor logs for moderation results"
    echo ""
    echo "See INSTALL_FREE_MODERATION.md for integration guide"
else
    echo "❌ =============================================="
    echo "❌ Some tests failed"
    echo "❌ =============================================="
    echo ""
    echo "Common issues:"
    echo "1. OpenAI API key not set or invalid"
    echo "   - Check apps/api/.env file"
    echo "   - Get FREE key at: https://platform.openai.com/api-keys"
    echo ""
    echo "2. TensorFlow/NSFW.js failed to load"
    echo "   - Check Node.js version (need 14+)"
    echo "   - Try: rm -rf node_modules && npm install"
    echo ""
    echo "3. FFmpeg not installed"
    echo "   - Install: brew install ffmpeg (macOS)"
    echo "   - Or: sudo apt-get install ffmpeg (Ubuntu)"
    echo ""
    echo "See test output above for specific errors"
    echo "See INSTALL_FREE_MODERATION.md for troubleshooting"
fi

echo ""

exit $TEST_RESULT
