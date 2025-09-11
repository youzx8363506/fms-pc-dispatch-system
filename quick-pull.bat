@echo off
chcp 65001 >nul
echo ========================================
echo 快速拉取远程代码更新
echo ========================================

echo 正在暂存本地修改...
git stash

echo 正在获取远程更新...
git fetch origin

echo 正在重置到远程最新版本...
git reset --hard origin/main
if errorlevel 1 git reset --hard origin/master

echo 正在清理未跟踪文件...
git clean -fd

echo ✅ 更新完成！
echo.
echo 提示：如需恢复暂存的修改，请运行：git stash pop
pause