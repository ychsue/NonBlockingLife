#!/usr/bin/env bash
## 利用 velopack 打包 DMG
## 0. 確認已安裝 velopack (vpk)，如果沒安裝，就使用 dotnet tool 安裝
if ! command -v vpk &> /dev/null; then
    dotnet tool install -g vpk
fi

## 1. 首先，先 dotnet publish
dotnet publish \
    src/Nbl.Desktop/Nbl.Desktop.csproj \
    -c Release \
    -r osx-arm64 \
    --self-contained true \
    -o ./src/Nbl.Desktop/bin/Release/net10.0/osx-arm64/publish

## 2. 使用 velopack 打包 DMG
vpk pack \
    --packDir ./src/Nbl.Desktop/bin/Release/net10.0/osx-arm64/publish \
    --packId io.github.ychsue.nonblockinglife \
    --packVersion 3.3.1 \
    --mainExe Nbl.Desktop \
    --icon ./src/Nbl.Desktop/Assets/icon.icns