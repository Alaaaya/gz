.class public Lcom/naif/homescreen/MainActivity;
.super Landroid/app/Activity;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/MemberClasses;
    value = {
        Lcom/naif/homescreen/MainActivity$Bridge;
    }
.end annotation


# static fields
.field private static final APP_HOST:Ljava/lang/String; = "appassets.androidplatform.net"

.field private static final REQ_PICK_FILE:I = 0x1

.field private static final START_URL:Ljava/lang/String; = "https://appassets.androidplatform.net/assets/index.html"


# instance fields
.field private fileCallback:Landroid/webkit/ValueCallback;
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "Landroid/webkit/ValueCallback<",
            "[",
            "Landroid/net/Uri;",
            ">;"
        }
    .end annotation
.end field

.field private webView:Landroid/webkit/WebView;


# direct methods
.method public static synthetic $r8$lambda$JeKyS4K5-P44dZyQJiLXljhJDLw(Lcom/naif/homescreen/MainActivity;Ljava/lang/String;)V
    .locals 0

    invoke-direct {p0, p1}, Lcom/naif/homescreen/MainActivity;->lambda$handleBack$0(Ljava/lang/String;)V

    return-void
.end method

.method public static synthetic $r8$lambda$uEh7QpMIBotEEFRwiOH9CEpsXRY(Lcom/naif/homescreen/MainActivity;)V
    .locals 0

    invoke-direct {p0}, Lcom/naif/homescreen/MainActivity;->handleBack()V

    return-void
.end method

.method static bridge synthetic -$$Nest$fgetfileCallback(Lcom/naif/homescreen/MainActivity;)Landroid/webkit/ValueCallback;
    .locals 0

    iget-object p0, p0, Lcom/naif/homescreen/MainActivity;->fileCallback:Landroid/webkit/ValueCallback;

    return-object p0
.end method

.method static bridge synthetic -$$Nest$fgetwebView(Lcom/naif/homescreen/MainActivity;)Landroid/webkit/WebView;
    .locals 0

    iget-object p0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    return-object p0
.end method

.method static bridge synthetic -$$Nest$fputfileCallback(Lcom/naif/homescreen/MainActivity;Landroid/webkit/ValueCallback;)V
    .locals 0

    iput-object p1, p0, Lcom/naif/homescreen/MainActivity;->fileCallback:Landroid/webkit/ValueCallback;

    return-void
.end method

.method static bridge synthetic -$$Nest$smdrawableToDataUrl(Landroid/graphics/drawable/Drawable;II)Ljava/lang/String;
    .locals 0

    invoke-static {p0, p1, p2}, Lcom/naif/homescreen/MainActivity;->drawableToDataUrl(Landroid/graphics/drawable/Drawable;II)Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method

.method public constructor <init>()V
    .locals 0

    .line 47
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    return-void
.end method

.method private static drawableToDataUrl(Landroid/graphics/drawable/Drawable;II)Ljava/lang/String;
    .locals 3

    .line 218
    sget-object v0, Landroid/graphics/Bitmap$Config;->ARGB_8888:Landroid/graphics/Bitmap$Config;

    invoke-static {p1, p2, v0}, Landroid/graphics/Bitmap;->createBitmap(IILandroid/graphics/Bitmap$Config;)Landroid/graphics/Bitmap;

    move-result-object v0

    .line 219
    new-instance v1, Landroid/graphics/Canvas;

    invoke-direct {v1, v0}, Landroid/graphics/Canvas;-><init>(Landroid/graphics/Bitmap;)V

    const/4 v2, 0x0

    .line 220
    invoke-virtual {p0, v2, v2, p1, p2}, Landroid/graphics/drawable/Drawable;->setBounds(IIII)V

    .line 221
    invoke-virtual {p0, v1}, Landroid/graphics/drawable/Drawable;->draw(Landroid/graphics/Canvas;)V

    .line 222
    new-instance p0, Ljava/io/ByteArrayOutputStream;

    invoke-direct {p0}, Ljava/io/ByteArrayOutputStream;-><init>()V

    .line 223
    sget-object p1, Landroid/graphics/Bitmap$CompressFormat;->PNG:Landroid/graphics/Bitmap$CompressFormat;

    const/16 p2, 0x64

    invoke-virtual {v0, p1, p2, p0}, Landroid/graphics/Bitmap;->compress(Landroid/graphics/Bitmap$CompressFormat;ILjava/io/OutputStream;)Z

    .line 224
    invoke-virtual {v0}, Landroid/graphics/Bitmap;->recycle()V

    .line 225
    new-instance p1, Ljava/lang/StringBuilder;

    const-string p2, "data:image/png;base64,"

    invoke-direct {p1, p2}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    invoke-virtual {p0}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B

    move-result-object p0

    const/4 p2, 0x2

    invoke-static {p0, p2}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object p0

    invoke-virtual {p1, p0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object p0

    invoke-virtual {p0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method

.method private handleBack()V
    .locals 3

    .line 158
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    new-instance v1, Lcom/naif/homescreen/MainActivity$$ExternalSyntheticLambda0;

    invoke-direct {v1, p0}, Lcom/naif/homescreen/MainActivity$$ExternalSyntheticLambda0;-><init>(Lcom/naif/homescreen/MainActivity;)V

    const-string v2, "(window.TVApp && window.TVApp.back()) || \'exit\'"

    invoke-virtual {v0, v2, v1}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    return-void
.end method

.method private hideSystemBars()V
    .locals 2

    .line 141
    invoke-virtual {p0}, Lcom/naif/homescreen/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;

    move-result-object v0

    const/16 v1, 0x1706

    invoke-virtual {v0, v1}, Landroid/view/View;->setSystemUiVisibility(I)V

    return-void
.end method

.method private synthetic lambda$handleBack$0(Ljava/lang/String;)V
    .locals 1

    if-eqz p1, :cond_1

    .line 159
    const-string v0, "exit"

    invoke-virtual {p1, v0}, Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z

    move-result p1

    if-eqz p1, :cond_0

    goto :goto_0

    :cond_0
    return-void

    :cond_1
    :goto_0
    const/4 p1, 0x1

    invoke-virtual {p0, p1}, Lcom/naif/homescreen/MainActivity;->moveTaskToBack(Z)Z

    return-void
.end method


# virtual methods
.method protected onActivityResult(IILandroid/content/Intent;)V
    .locals 3

    .line 189
    invoke-super {p0, p1, p2, p3}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V

    const/4 v0, 0x1

    if-ne p1, v0, :cond_3

    .line 190
    iget-object p1, p0, Lcom/naif/homescreen/MainActivity;->fileCallback:Landroid/webkit/ValueCallback;

    if-eqz p1, :cond_3

    const/4 p1, -0x1

    const/4 v1, 0x0

    if-ne p2, p1, :cond_1

    if-eqz p3, :cond_1

    .line 193
    invoke-virtual {p3}, Landroid/content/Intent;->getClipData()Landroid/content/ClipData;

    move-result-object p1

    const/4 p2, 0x0

    if-eqz p1, :cond_0

    .line 194
    invoke-virtual {p3}, Landroid/content/Intent;->getClipData()Landroid/content/ClipData;

    move-result-object p1

    invoke-virtual {p1}, Landroid/content/ClipData;->getItemCount()I

    move-result p1

    .line 195
    new-array v0, p1, [Landroid/net/Uri;

    :goto_0
    if-ge p2, p1, :cond_2

    .line 196
    invoke-virtual {p3}, Landroid/content/Intent;->getClipData()Landroid/content/ClipData;

    move-result-object v2

    invoke-virtual {v2, p2}, Landroid/content/ClipData;->getItemAt(I)Landroid/content/ClipData$Item;

    move-result-object v2

    invoke-virtual {v2}, Landroid/content/ClipData$Item;->getUri()Landroid/net/Uri;

    move-result-object v2

    aput-object v2, v0, p2

    add-int/lit8 p2, p2, 0x1

    goto :goto_0

    .line 197
    :cond_0
    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object p1

    if-eqz p1, :cond_1

    .line 198
    new-array v0, v0, [Landroid/net/Uri;

    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object p1

    aput-object p1, v0, p2

    goto :goto_1

    :cond_1
    move-object v0, v1

    .line 201
    :cond_2
    :goto_1
    iget-object p1, p0, Lcom/naif/homescreen/MainActivity;->fileCallback:Landroid/webkit/ValueCallback;

    invoke-interface {p1, v0}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V

    .line 202
    iput-object v1, p0, Lcom/naif/homescreen/MainActivity;->fileCallback:Landroid/webkit/ValueCallback;

    :cond_3
    return-void
.end method

.method public onBackPressed()V
    .locals 0

    .line 166
    invoke-direct {p0}, Lcom/naif/homescreen/MainActivity;->handleBack()V

    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 5

    .line 58
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    .line 60
    new-instance v0, Landroid/widget/FrameLayout;

    invoke-direct {v0, p0}, Landroid/widget/FrameLayout;-><init>(Landroid/content/Context;)V

    .line 61
    const-string v1, "#05070c"

    invoke-static {v1}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I

    move-result v2

    invoke-virtual {v0, v2}, Landroid/widget/FrameLayout;->setBackgroundColor(I)V

    .line 62
    new-instance v2, Landroid/webkit/WebView;

    invoke-direct {v2, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    iput-object v2, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    .line 63
    invoke-static {v1}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I

    move-result v1

    invoke-virtual {v2, v1}, Landroid/webkit/WebView;->setBackgroundColor(I)V

    .line 64
    iget-object v1, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    new-instance v2, Landroid/widget/FrameLayout$LayoutParams;

    const/4 v3, -0x1

    invoke-direct {v2, v3, v3}, Landroid/widget/FrameLayout$LayoutParams;-><init>(II)V

    invoke-virtual {v0, v1, v2}, Landroid/widget/FrameLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 66
    invoke-virtual {p0, v0}, Lcom/naif/homescreen/MainActivity;->setContentView(Landroid/view/View;)V

    .line 67
    invoke-direct {p0}, Lcom/naif/homescreen/MainActivity;->hideSystemBars()V

    .line 69
    invoke-virtual {p0}, Lcom/naif/homescreen/MainActivity;->getApplicationInfo()Landroid/content/pm/ApplicationInfo;

    move-result-object v0

    iget v0, v0, Landroid/content/pm/ApplicationInfo;->flags:I

    and-int/lit8 v0, v0, 0x2

    const/4 v1, 0x1

    if-eqz v0, :cond_0

    .line 70
    invoke-static {v1}, Landroid/webkit/WebView;->setWebContentsDebuggingEnabled(Z)V

    .line 73
    :cond_0
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object v0

    .line 74
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V

    .line 75
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V

    const/4 v2, 0x0

    .line 76
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V

    .line 77
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setAllowContentAccess(Z)V

    .line 78
    invoke-virtual {v0, v2}, Landroid/webkit/WebSettings;->setMediaPlaybackRequiresUserGesture(Z)V

    const/16 v3, 0x64

    .line 79
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setTextZoom(I)V

    .line 80
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setUseWideViewPort(Z)V

    .line 81
    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setLoadWithOverviewMode(Z)V

    .line 83
    new-instance v0, Landroidx/webkit/WebViewAssetLoader$Builder;

    invoke-direct {v0}, Landroidx/webkit/WebViewAssetLoader$Builder;-><init>()V

    const-string v3, "appassets.androidplatform.net"

    .line 84
    invoke-virtual {v0, v3}, Landroidx/webkit/WebViewAssetLoader$Builder;->setDomain(Ljava/lang/String;)Landroidx/webkit/WebViewAssetLoader$Builder;

    move-result-object v0

    new-instance v3, Landroidx/webkit/WebViewAssetLoader$AssetsPathHandler;

    invoke-direct {v3, p0}, Landroidx/webkit/WebViewAssetLoader$AssetsPathHandler;-><init>(Landroid/content/Context;)V

    .line 85
    const-string v4, "/assets/"

    invoke-virtual {v0, v4, v3}, Landroidx/webkit/WebViewAssetLoader$Builder;->addPathHandler(Ljava/lang/String;Landroidx/webkit/WebViewAssetLoader$PathHandler;)Landroidx/webkit/WebViewAssetLoader$Builder;

    move-result-object v0

    .line 86
    invoke-virtual {v0}, Landroidx/webkit/WebViewAssetLoader$Builder;->build()Landroidx/webkit/WebViewAssetLoader;

    move-result-object v0

    .line 88
    iget-object v3, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    new-instance v4, Lcom/naif/homescreen/MainActivity$1;

    invoke-direct {v4, p0, v0}, Lcom/naif/homescreen/MainActivity$1;-><init>(Lcom/naif/homescreen/MainActivity;Landroidx/webkit/WebViewAssetLoader;)V

    invoke-virtual {v3, v4}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    .line 101
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    new-instance v3, Lcom/naif/homescreen/MainActivity$2;

    invoke-direct {v3, p0}, Lcom/naif/homescreen/MainActivity$2;-><init>(Lcom/naif/homescreen/MainActivity;)V

    invoke-virtual {v0, v3}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V

    .line 121
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    new-instance v3, Lcom/naif/homescreen/MainActivity$Bridge;

    const/4 v4, 0x0

    invoke-direct {v3, p0, v4}, Lcom/naif/homescreen/MainActivity$Bridge;-><init>(Lcom/naif/homescreen/MainActivity;Lcom/naif/homescreen/MainActivity-IA;)V

    const-string v4, "TV"

    invoke-virtual {v0, v3, v4}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V

    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;
    new-instance v3, Lcom/naif/homescreen/AdhanAudio;
    invoke-direct {v3, p0}, Lcom/naif/homescreen/AdhanAudio;-><init>(Landroid/content/Context;)V
    const-string v4, "PrayerAudio"
    invoke-virtual {v0, v3, v4}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V

    .line 123
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v3, 0x21

    if-lt v0, v3, :cond_1

    .line 124
    invoke-virtual {p0}, Lcom/naif/homescreen/MainActivity;->getOnBackInvokedDispatcher()Landroid/window/OnBackInvokedDispatcher;

    move-result-object v0

    new-instance v3, Lcom/naif/homescreen/MainActivity$$ExternalSyntheticLambda1;

    invoke-direct {v3, p0}, Lcom/naif/homescreen/MainActivity$$ExternalSyntheticLambda1;-><init>(Lcom/naif/homescreen/MainActivity;)V

    invoke-interface {v0, v2, v3}, Landroid/window/OnBackInvokedDispatcher;->registerOnBackInvokedCallback(ILandroid/window/OnBackInvokedCallback;)V

    .line 128
    :cond_1
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setFocusable(Z)V

    .line 129
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setFocusableInTouchMode(Z)V

    .line 130
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->requestFocus()Z

    if-eqz p1, :cond_2

    .line 133
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0, p1}, Landroid/webkit/WebView;->restoreState(Landroid/os/Bundle;)Landroid/webkit/WebBackForwardList;

    return-void

    .line 135
    :cond_2
    iget-object p1, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    const-string v0, "https://appassets.androidplatform.net/assets/index.html"

    invoke-virtual {p1, v0}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    return-void
.end method

.method protected onDestroy()V
    .locals 1

    invoke-static {}, Lcom/naif/homescreen/AdhanAudio;->stopAll()V

    .line 208
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    if-eqz v0, :cond_0

    .line 209
    invoke-virtual {v0}, Landroid/webkit/WebView;->destroy()V

    const/4 v0, 0x0

    .line 210
    iput-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    .line 212
    :cond_0
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V

    return-void
.end method

.method protected onPause()V
    .locals 1

    invoke-static {}, Lcom/naif/homescreen/AdhanAudio;->stopAll()V

    .line 177
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onPause()V

    .line 178
    invoke-super {p0}, Landroid/app/Activity;->onPause()V

    return-void
.end method

.method protected onResume()V
    .locals 1

    .line 171
    invoke-super {p0}, Landroid/app/Activity;->onResume()V

    .line 172
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onResume()V

    return-void
.end method

.method protected onSaveInstanceState(Landroid/os/Bundle;)V
    .locals 1

    .line 183
    invoke-super {p0, p1}, Landroid/app/Activity;->onSaveInstanceState(Landroid/os/Bundle;)V

    .line 184
    iget-object v0, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {v0, p1}, Landroid/webkit/WebView;->saveState(Landroid/os/Bundle;)Landroid/webkit/WebBackForwardList;

    return-void
.end method

.method public onWindowFocusChanged(Z)V
    .locals 0

    .line 149
    invoke-super {p0, p1}, Landroid/app/Activity;->onWindowFocusChanged(Z)V

    if-eqz p1, :cond_0

    .line 151
    invoke-direct {p0}, Lcom/naif/homescreen/MainActivity;->hideSystemBars()V

    .line 152
    iget-object p1, p0, Lcom/naif/homescreen/MainActivity;->webView:Landroid/webkit/WebView;

    invoke-virtual {p1}, Landroid/webkit/WebView;->requestFocus()Z

    :cond_0
    return-void
.end method
