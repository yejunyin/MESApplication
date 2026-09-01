package com.example.mesapplication

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.Settings
import android.util.Log
import android.view.GestureDetector
import android.view.KeyEvent
import android.view.MotionEvent
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private lateinit var gestureDetector: GestureDetector
    
    // 更新配置
    private val UPDATE_BASE_URL = "http://192.168.1.155:3000/Download/"
    private val UPDATE_JSON_URL = UPDATE_BASE_URL + "output-metadata.json"
    private var serverApkName: String = "app-debug.apk" // 默认名称
    private var downloadId: Long = -1L
    
    // 东集及常见 PDA 扫码 Action 列表
    private val SCAN_ACTIONS = arrayOf(
        "com.android.server.scannerservice.broadcast",
        "com.android.scanner.broadcast",
        "com.seuic.scanner.action.SCANNER_RESULT",
        "android.intent.ACTION_DECODE_DATA"
    )
    private val DATA_KEY = "scannerdata"

    private val scanReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            Log.d("ScanReceiver", "Received Intent Action: ${intent?.action}")
            processScanIntent(intent)
        }
    }

    private fun processScanIntent(intent: Intent?) {
        if (intent == null) return
        
        val extras = intent.extras
        var result: String? = null
        
        // 1. 打印所有 Extra，用于深层排查
        Log.d("ScanReceiver", "--- Extras Debug ---")
        extras?.keySet()?.forEach { key ->
            val value = extras.get(key)
            Log.d("ScanReceiver", "Key: $key, Value: $value")
        }

        // 2. 提取条码内容 (尝试多种常见 Key)
        val dataKeys = arrayOf(DATA_KEY, "data", "barcode_string", "barcode", "value")
        for (key in dataKeys) {
            val data = intent.getStringExtra(key)
            if (!data.isNullOrEmpty()) {
                result = data
                break
            }
        }

        // 3. 尝试 byte[] 兼容
        if (result.isNullOrEmpty()) {
            val byteData = intent.getByteArrayExtra(DATA_KEY) ?: intent.getByteArrayExtra("data")
            if (byteData != null) result = String(byteData)
        }

        if (!result.isNullOrEmpty()) {
            val finalCode = result!!.trim()
            Log.i("ScanReceiver", "Success: $finalCode")
            Toast.makeText(this, "扫码接入: $finalCode", Toast.LENGTH_SHORT).show()
            
            webView.post {
                webView.evaluateJavascript("if(window.onNativeScan) { window.onNativeScan('$finalCode'); }", null)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        // 启动时清理旧的更新包
        cleanupUpdateFile()

        webView = findViewById(R.id.webView)
        WebView.setWebContentsDebuggingEnabled(true)

        setupGestureDetector()
        checkUpdate()
        registerDownloadReceiver()

        webView.webViewClient = object : WebViewClient() {
            override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                super.onReceivedError(view, request, error)
                Log.e("WebViewError", "Error loading ${request?.url}: ${error?.description}")
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                Log.d("WebViewConsole", "${consoleMessage?.message()} -- From line ${consoleMessage?.lineNumber()} of ${consoleMessage?.sourceId()}")
                return true
            }
        }

        val webSettings: WebSettings = webView.settings
        webSettings.javaScriptEnabled = true
        webSettings.domStorageEnabled = true
        webSettings.allowFileAccess = true
        webSettings.allowContentAccess = true
        webSettings.allowFileAccessFromFileURLs = true
        webSettings.allowUniversalAccessFromFileURLs = true
        webSettings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        webSettings.databaseEnabled = false
        webSettings.cacheMode = WebSettings.LOAD_NO_CACHE
        webSettings.useWideViewPort = true
        webSettings.loadWithOverviewMode = true

        webView.addJavascriptInterface(object {
            @JavascriptInterface
            fun log(msg: String) { Log.d("JSBridge", msg) }
        }, "NativeBridge")

        val url = "file:///android_asset/web/index.html?t=" + System.currentTimeMillis()
        webView.loadUrl(url)
    }

    // 处理以 Activity 意图方式发送的扫码结果
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        Log.d("MainActivity", "onNewIntent Action: ${intent.action}")
        processScanIntent(intent)
    }

    // 监控物理按键
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) {
            Log.d("KeyEvent", "Code: ${event.keyCode}, Char: ${event.displayLabel}, Meta: ${event.metaState}")
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onResume() {
        super.onResume()
        // 注册所有可能的扫码 Action
        val filter = IntentFilter()
        SCAN_ACTIONS.forEach { filter.addAction(it) }
        
        // 注意：不要 addCategory(Intent.CATEGORY_DEFAULT)，增加兼容性
        
        ContextCompat.registerReceiver(
            this,
            scanReceiver,
            filter,
            ContextCompat.RECEIVER_EXPORTED
        )
        
        Log.d("MainActivity", "Multi-Action Scanner Registered")
        Toast.makeText(this, "扫码监听已就绪", Toast.LENGTH_SHORT).show()
    }

    override fun onPause() {
        super.onPause()
        unregisterReceiver(scanReceiver)
    }

    override fun onDestroy() {
        super.onDestroy()
        try {
            unregisterReceiver(downloadReceiver)
        } catch (e: Exception) {
            // Ignore if not registered
        }
    }

    // --- 手势与返回逻辑 ---

    private fun setupGestureDetector() {
        gestureDetector = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onFling(
                e1: MotionEvent?,
                e2: MotionEvent,
                velocityX: Float,
                velocityY: Float
            ): Boolean {
                if (e1 == null) return false
                val deltaX = e2.x - e1.x
                val deltaY = Math.abs(e2.y - e1.y)

                // 右滑判定：X轴位移 > 150，且 X轴位移显著大于 Y轴位移
                if (deltaX > 150 && deltaX > deltaY * 2) {
                    Log.d("Gesture", "Detected Right Swipe")
                    webView.post {
                        webView.evaluateJavascript("if(window.onNativeBack) { window.onNativeBack(); }", null)
                    }
                    return true
                }
                return false
            }
        })

        webView.setOnTouchListener { _, event ->
            gestureDetector.onTouchEvent(event)
            false // 不拦截，让 WebView 继续处理滚动等事件
        }
    }

    // --- 自动更新逻辑 ---

    private fun checkUpdate() {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                Log.d("UpdateCheck", "Starting check from: $UPDATE_JSON_URL")
                val connection = URL(UPDATE_JSON_URL).openConnection() as HttpURLConnection
                connection.connectTimeout = 5000
                connection.readTimeout = 5000
                connection.useCaches = false // 禁用缓存
                connection.addRequestProperty("Cache-Control", "no-cache")
                
                val responseCode = connection.responseCode
                if (responseCode != HttpURLConnection.HTTP_OK) {
                    Log.e("UpdateCheck", "Server returned HTTP $responseCode")
                    return@launch
                }

                val jsonString = connection.inputStream.bufferedReader().use { it.readText() }
                Log.d("UpdateCheck", "JSON Received: $jsonString")
                
                val json = JSONObject(jsonString)
                val elements = json.optJSONArray("elements")
                var serverVersion = 0
                
                if (elements != null && elements.length() > 0) {
                    val element = elements.getJSONObject(0)
                    serverVersion = element.optInt("versionCode", 0)
                    serverApkName = element.optString("outputFile", "app-debug.apk")
                } else {
                    serverVersion = json.optInt("versionCode", 0)
                }

                val pInfo = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
                    packageManager.getPackageInfo(packageName, 0)
                } else {
                    @Suppress("DEPRECATION")
                    packageManager.getPackageInfo(packageName, 0)
                }
                
                val currentVersion = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
                    pInfo.longVersionCode
                } else {
                    @Suppress("DEPRECATION")
                    pInfo.versionCode.toLong()
                }

                Log.d("UpdateCheck", "Version Comparison - Server: $serverVersion, Local: $currentVersion")

                if (serverVersion > currentVersion) {
                    Log.d("UpdateCheck", "New version found!")
                    withContext(Dispatchers.Main) {
                        showUpdateDialog()
                    }
                } else {
                    Log.d("UpdateCheck", "App is up to date.")
                }
            } catch (e: Exception) {
                Log.e("UpdateCheck", "Error: ${e.message}")
                e.printStackTrace()
                withContext(Dispatchers.Main) {
                    // 仅用于调试阶段，方便在 PDA 上直接看到报错
                    Toast.makeText(this@MainActivity, "更新检查失败: ${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun showUpdateDialog() {
        AlertDialog.Builder(this)
            .setTitle("发现新版本")
            .setMessage("系统检测到新版本，建议立即更新以获得更好体验。")
            .setPositiveButton("立即下载") { _, _ ->
                startDownload()
            }
            .setNegativeButton("稍后", null)
            .show()
    }

    private fun startDownload() {
        try {
            val downloadUrl = UPDATE_BASE_URL + serverApkName.trim()
            Log.d("Download", "Starting download from: $downloadUrl")
            
            val dm = getSystemService(DOWNLOAD_SERVICE) as? DownloadManager
            if (dm == null) {
                Log.e("Download", "DownloadManager not available")
                Toast.makeText(this, "系统下载器不可用", Toast.LENGTH_SHORT).show()
                return
            }

            val request = DownloadManager.Request(Uri.parse(downloadUrl))
            // 确保网络权限已在 Manifest 声明，否则此处可能闪退
            request.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI or DownloadManager.Request.NETWORK_MOBILE)
            request.setTitle("MES系统更新")
            request.setDescription("正在下载新版本安装包...")
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            
            // 部分 PDA 设备对 MIME 类型敏感，确保正确
            request.setMimeType("application/vnd.android.package-archive")
            
            // 使用应用私有目录，无需申请外部存储写权限 (API 19+)
            val destinationFile = File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "app-update.apk")
            if (destinationFile.exists()) {
                destinationFile.delete()
            }
            
            request.setDestinationUri(Uri.fromFile(destinationFile))

            downloadId = dm.enqueue(request)
            Log.d("Download", "Enqueued with ID: $downloadId")
            Toast.makeText(this, "正在后台下载更新...", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Log.e("Download", "Start download failed: ${e.message}")
            e.printStackTrace()
            Toast.makeText(this, "启动下载失败: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private val downloadReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
            if (downloadId == id) {
                installApk()
            }
        }
    }

    private fun registerDownloadReceiver() {
        ContextCompat.registerReceiver(
            this,
            downloadReceiver,
            IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE),
            ContextCompat.RECEIVER_EXPORTED
        )
    }

    /**
     * 清理下载目录中的更新安装包
     */
    private fun cleanupUpdateFile() {
        try {
            val apkFile = File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "app-update.apk")
            if (apkFile.exists()) {
                val deleted = apkFile.delete()
                Log.d("UpdateCleanup", "Stale APK found and deleted: $deleted")
            }
        } catch (e: Exception) {
            Log.e("UpdateCleanup", "Failed to cleanup: ${e.message}")
        }
    }

    private fun installApk() {
        val apkFile = File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "app-update.apk")
        if (!apkFile.exists()) {
            Log.e("Install", "APK file not found at: ${apkFile.absolutePath}")
            return
        }

        // 1. Android 8.0+ 权限检查
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!packageManager.canRequestPackageInstalls()) {
                Log.w("Install", "No permission to install unknown apps. Redirecting to settings...")
                AlertDialog.Builder(this)
                    .setTitle("需要安装权限")
                    .setMessage("为了完成系统更新，请在随后的设置页面中开启“允许安装未知应用”权限。")
                    .setPositiveButton("去设置") { _, _ ->
                        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES)
                        intent.data = Uri.parse("package:$packageName")
                        startActivity(intent)
                    }
                    .setNegativeButton("取消", null)
                    .show()
                return
            }
        }

        // 2. 执行安装意图
        val intent = Intent(Intent.ACTION_VIEW)
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)

        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apkFile)
        intent.setDataAndType(uri, "application/vnd.android.package-archive")
        
        try {
            Log.d("Install", "Starting installation prompt for: $uri")
            startActivity(intent)
        } catch (e: Exception) {
            Log.e("Install", "Install failed: ${e.message}")
            Toast.makeText(this, "唤起安装失败，请手动安装: ${apkFile.name}", Toast.LENGTH_LONG).show()
        }
    }
}
