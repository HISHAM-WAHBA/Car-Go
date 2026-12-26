package eg.cargo;
import android.app.*; import android.os.*; import android.webkit.*;
public class Admin extends Activity {
  static final String URL="https://cargo-admin.ak3140405.workers.dev/";
  public void onCreate(Bundle b){ super.onCreate(b);
    WebView w=new WebView(this); w.getSettings().setJavaScriptEnabled(true);
    w.setWebChromeClient(new WebChromeClient());
    w.setWebViewClient(new WebViewClient(){
      public void onReceivedError(WebView v,int c,String d,String u){
        v.loadDataWithBaseURL(null,"<meta charset='utf-8'><body dir='rtl' style='background:#0f1a17;color:#fff;text-align:center;padding:40px'><h3>تعذر الاتصال. تأكد من الإنترنت.</h3><a style='color:#b7e43b;font-size:22px' href='"+URL+"'>إعادة المحاولة</a>","text/html","utf-8",null); } });
    w.loadUrl(URL); setContentView(w); }
}
