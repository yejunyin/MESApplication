# Walkthrough - Fixed Invalid Resource File Extensions

I have successfully resolved the build error `The file name must end with .xml or .png` by removing several invalid Windows shortcut files (`.lnk`) that were present in the `app/src/main/res` directory.

## Changes Made

### Resource Cleanup
I identified and removed 11 `.lnk` files from various subdirectories within `app/src/main/res`. These files are not supported by the Android resource packaging tool (AAPT2).

The following files were deleted:
- `res/Kingdee.BOS.MDSCommonLib.dll.lnk`
- `res/drawable/uicrx.lnk`
- `res/layout/DevExpress.XtraLayout.v22.1.dll.lnk`
- `res/mipmap-anydpi/FarPoint.Localization.dll.lnk`
- `res/mipmap-hdpi/NPOI.OOXML.dll.lnk`
- `res/mipmap-mdpi/Kingdee.BOS.Mobile.ServiceHelper.dll.lnk`
- `res/mipmap-xhdpi/Kingdee.BOS.KDSReportCommon.dll.lnk`
- `res/mipmap-xxhdpi/Kingdee.XT.Open.dll.lnk`
- `res/mipmap-xxxhdpi/TemporaryGeneratedFile_5937a670-0e60-4077-877b-f7221da3dda1.cs.lnk`
- `res/values/bltcn.lnk`
- `res/xml/Ben.HL.Bill.BusinessPlugIn.csproj.lnk`

## Verification Results

### Automated Tests
- **Resource Packaging**: Ran `./gradlew :app:packageDebugResources` and it completed successfully.
- **Full Build**: Ran `./gradlew assembleDebug` and the project built successfully.

> [!TIP]
> Always ensure that only supported file types (e.g., `.xml`, `.png`, `.jpg`, `.webp`) are placed in the `res` directory. Non-resource files or shortcuts should be kept outside of the `src/main/res` folder.
