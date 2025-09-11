@echo off
echo ========================================
echo Quick Pull from Remote
echo ========================================

echo Stashing local changes...
git stash

echo Fetching remote updates...
git fetch origin

echo Resetting to remote latest version...
git reset --hard origin/main
if errorlevel 1 git reset --hard origin/master

echo Cleaning untracked files...
git clean -fd

echo Success! Update completed.
echo.
echo Tip: To restore stashed changes, run: git stash pop
pause