# Fix Build Error: Invalid Resource File Extensions

The project build is failing with the error `The file name must end with .xml or .png` because several Windows shortcut files (`.lnk`) have been placed inside the `app/src/main/res` directory. Android resource directories only support specific file extensions (e.g., `.xml`, `.png`, `.jpg`, `.webp`).

## Proposed Changes

### [Component Name] Clean up Resource Files

I will remove all `.lnk` files from the `app/src/main/res` directory and its subdirectories.

#### [DELETE] [Kingdee.BOS.MDSCommonLib.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/Kingdee.BOS.MDSCommonLib.dll.lnk)
#### [DELETE] [uicrx.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/drawable/uicrx.lnk)
#### [DELETE] [DevExpress.XtraLayout.v22.1.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/layout/DevExpress.XtraLayout.v22.1.dll.lnk)
#### [DELETE] [FarPoint.Localization.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-anydpi/FarPoint.Localization.dll.lnk)
#### [DELETE] [NPOI.OOXML.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-hdpi/NPOI.OOXML.dll.lnk)
#### [DELETE] [Kingdee.BOS.Mobile.ServiceHelper.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-mdpi/Kingdee.BOS.Mobile.ServiceHelper.dll.lnk)
#### [DELETE] [Kingdee.BOS.KDSReportCommon.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-xhdpi/Kingdee.BOS.KDSReportCommon.dll.lnk)
#### [DELETE] [Kingdee.XT.Open.dll.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-xxhdpi/Kingdee.XT.Open.dll.lnk)
#### [DELETE] [TemporaryGeneratedFile_5937a670-0e60-4077-877b-f7221da3dda1.cs.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/mipmap-xxxhdpi/TemporaryGeneratedFile_5937a670-0e60-4077-877b-f7221da3dda1.cs.lnk)
#### [DELETE] [bltcn.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/values/bltcn.lnk)
#### [DELETE] [Ben.HL.Bill.BusinessPlugIn.csproj.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/xml/Ben.HL.Bill.BusinessPlugIn.csproj.lnk)

## Verification Plan

### Automated Tests
- Run `./gradlew :app:packageDebugResources` to ensure the resource packaging task succeeds.
- Run a full build `./gradlew assembleDebug` to verify the entire build process.

### Manual Verification
- Confirm that no other invalid files remain in the `res` directory.
