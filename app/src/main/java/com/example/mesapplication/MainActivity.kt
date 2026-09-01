package com.example.mesapplication

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Bundle
import android.util.Log
import android.view.KeyEvent
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    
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

        webView = findViewById(R.id.webView)
        WebView.setWebContentsDebuggingEnabled(true)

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
}
