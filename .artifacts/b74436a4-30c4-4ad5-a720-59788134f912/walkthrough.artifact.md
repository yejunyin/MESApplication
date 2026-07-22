# Walkthrough - Fixed Invalid Resource File Extensions

I have successfully fixed the build issue by removing invalid `.lnk` (Windows shortcut) files from the `app/src/main/res` directory. These files were causing the Android Asset Packaging Tool (AAPT2) to fail with the error: `The file name must end with .xml or .png`.

## Changes Made

### Resource Cleanup

I identified and deleted 11 invalid shortcut files that were likely accidentally included during a file copy operation:

- `app/src/main/res/DevExpress.Pdf.v22.1.Core.dll.lnk`
- `app/src/main/res/drawable/jnny.lnk`
- `app/src/main/res/layout/Kingdee.BOS.ProductModel.dll.lnk`
- `app/src/main/res/mipmap-anydpi/DevExpress.XtraEditors.v22.1.dll.lnk`
- `app/src/main/res/mipmap-hdpi/flsd.lnk`
- `app/src/main/res/mipmap-mdpi/ThoughtWorks.QRCode.dll.lnk`
- `app/src/main/res/mipmap-xhdpi/Microsoft.Office.Interop.Word.dll.lnk`
- `app/src/main/res/mipmap-xxhdpi/Kingdee.BOS.Mobile.ServiceHelper.dll.lnk`
- `app/src/main/res/mipmap-xxxhdpi/DevExpress.Data.Desktop.v22.1.dll.lnk`
- `app/src/main/res/values/AWSSDK.S3.dll.lnk`
- `app/src/main/res/xml/htae.lnk`

## Verification Results

### Automated Tests
- **Resource Packaging**: Ran `./gradlew :app:packageDebugResources` - **PASSED**
- **Full Build**: Ran `./gradlew assembleDebug` - **PASSED**

The project now builds successfully without any resource-related errors.
