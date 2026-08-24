# Implementation Plan - Fix build error "The file name must end with .xml or .png"

The build is failing because there are several Windows shortcut files (`.lnk`) inside the `res/` directory. Android's resource compiler (`aapt2`) only allows specific file types in these directories (mostly `.xml` and `.png`).

## Proposed Changes

### Clean up `res/` directory
I will remove all `.lnk` files from the `app/src/main/res/` directory. These files are not valid Android resources and are causing the build failure.

The following files in `res/` will be removed:
- `app/src/main/res/Kingdee.BOS.FileServer.ProxyService.dll.lnk`
- `app/src/main/res/drawable/nvbwqe.lnk`
- `app/src/main/res/layout/Ben.HL.FIN.FA.Business.PlugIn.lnk`
- `app/src/main/res/mipmap-anydpi/myjg.lnk`
- `app/src/main/res/mipmap-hdpi/uqowa.lnk`
- `app/src/main/res/mipmap-mdpi/AWSSDK.Core.dll.lnk`
- `app/src/main/res/mipmap-xhdpi/IronPython.dll.lnk`
- `app/src/main/res/mipmap-xxhdpi/gleujp.lnk`
- `app/src/main/res/mipmap-xxxhdpi/Microsoft.Office.Interop.Visio.dll.lnk`
- `app/src/main/res/values/AWSSDK.Core.dll.lnk`
- `app/src/main/res/xml/Ben.HL.FIN.FA.Business.PlugIn.lnk`

### Optional: General Clean up
There are many other `.lnk` files scattered across the project (in `java/`, `assets/`, etc.). While they may not all cause immediate build errors, they are junk files (shortcuts to DLLs) that do not belong in an Android project. I will also remove them to ensure a clean state.

## Verification Plan

### Automated Tests
- Run `./gradlew :app:packageDebugResources` to verify that the resource compilation error is resolved.
- Run a full build using `./gradlew assembleDebug`.

### Manual Verification
- Verify that the `.lnk` files are no longer present in the `app/src/main/res/` directory.
