.class Lcom/naif/homescreen/MainActivity$1;
.super Landroid/webkit/WebViewClient;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/naif/homescreen/MainActivity;->onCreate(Landroid/os/Bundle;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/naif/homescreen/MainActivity;

.field final synthetic val$assetLoader:Landroidx/webkit/WebViewAssetLoader;


# direct methods
.method constructor <init>(Lcom/naif/homescreen/MainActivity;Landroidx/webkit/WebViewAssetLoader;)V
    .locals 0

    .line 88
    iput-object p1, p0, Lcom/naif/homescreen/MainActivity$1;->this$0:Lcom/naif/homescreen/MainActivity;

    iput-object p2, p0, Lcom/naif/homescreen/MainActivity$1;->val$assetLoader:Landroidx/webkit/WebViewAssetLoader;

    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V

    return-void
.end method


# virtual methods
.method public shouldInterceptRequest(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Landroid/webkit/WebResourceResponse;
    .locals 1

    invoke-static {p2}, Lcom/naif/homescreen/PrayerProxy;->intercept(Landroid/webkit/WebResourceRequest;)Landroid/webkit/WebResourceResponse;
    move-result-object v0
    if-eqz v0, :original_assets
    return-object v0
    :original_assets

    .line 91
    iget-object p1, p0, Lcom/naif/homescreen/MainActivity$1;->val$assetLoader:Landroidx/webkit/WebViewAssetLoader;

    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;

    move-result-object p2

    invoke-virtual {p1, p2}, Landroidx/webkit/WebViewAssetLoader;->shouldInterceptRequest(Landroid/net/Uri;)Landroid/webkit/WebResourceResponse;

    move-result-object p1

    return-object p1
.end method

.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .locals 0

    .line 96
    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;

    move-result-object p1

    invoke-virtual {p1}, Landroid/net/Uri;->getHost()Ljava/lang/String;

    move-result-object p1

    const-string p2, "appassets.androidplatform.net"

    invoke-virtual {p2, p1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result p1

    xor-int/lit8 p1, p1, 0x1

    return p1
.end method
