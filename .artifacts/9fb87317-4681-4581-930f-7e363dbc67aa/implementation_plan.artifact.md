# Implementation Plan - Generate UI based on Assets Images

The goal is to create a complete mobile web interface within the `app/src/main/assets/web/` directory that matches the designs provided in the assets folder.

## User Review Required

> [!IMPORTANT]
> The implementation will use HTML/CSS/JavaScript (WebView-based) as the project currently uses a `WebView` in `MainActivity`. If a native Android (Compose/XML) implementation is preferred, please let me know.

## Proposed Changes

### Web Interface Components (Assets)

I will create/update the following files in `app/src/main/assets/web/`:

#### [MODIFY] [home.html](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/home.html)
- Update layout order to match `登入后界面.png`: Header -> Stepper -> Scan -> Pending List -> Stats -> Bottom Nav.
- Add dashed borders for sections and refine styling to match the purple/white theme.

#### [NEW] [inspection.html](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/inspection.html)
- Implement the "Inspection Detail" screen based on `682_188.png` and `683_188.png`.
- Include product info, barcode list, defect entry section, and summary.

#### [NEW] [confirm.html](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/confirm.html)
- Implement the "Confirm Submission" screen based on `684_188.png`.
- Display summary of inspection results and ERP API call info.

#### [NEW] [success.html](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/success.html)
- Implement the "Success" screen based on `685_188.png`.
- Show success status and ERP response details.

#### [NEW] [records.html](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/records.html)
- Implement the "Inspection Records" screen based on `686_188.png`.
- List historical inspection records with search and filter capabilities.

### Navigation Logic
- Update JS in all files to handle navigation between these pages (e.g., clicking a pending item goes to `inspection.html`, clicking "Next" goes to `confirm.html`, etc.).

## Verification Plan

### Manual Verification
- Deploy the app to an Android device or emulator.
- Verify each screen matches the corresponding image in `assets`.
- Test the flow from Home -> Inspection -> Confirm -> Success.
- Verify the Records list is accessible via the bottom navigation.
