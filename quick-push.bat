@echo off
chcp 65001 >nul
echo ========================================
echo 快速提交本地修改
echo ========================================

echo 当前修改状态：
git status --porcelain

echo.
set /p commit_msg="请输入提交信息（留空使用默认信息）: "
if "%commit_msg%"=="" set "commit_msg=更新代码 - %date% %time%"

echo.
echo 正在添加所有修改...
git add .

echo 正在创建提交...
git commit -m "%commit_msg%

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>"

echo 正在推送到远程仓库...
git push origin
if errorlevel 1 (
    git push origin main
    if errorlevel 1 git push origin master
)

echo ✅ 提交完成！
pause