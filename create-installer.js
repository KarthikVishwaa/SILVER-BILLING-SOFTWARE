const electronInstaller = require('electron-winstaller');

async function createInstaller() {
    try {
        await electronInstaller.createWindowsInstaller({
            appDirectory: './dist/win-unpacked',
            outputDirectory: './installer',
            authors: 'Silver Billing',
            exe: 'Silver Billing.exe',
            description: 'Silver Shop Billing Software',
            version: '1.0.0',
            setupExe: 'SilverBilling-Setup.exe',
            noMsi: true,
            setupIcon: './build/icon.ico'
        });
        console.log('Installer created successfully!');
    } catch (e) {
        console.log(`Error: ${e.message}`);
    }
}

createInstaller();