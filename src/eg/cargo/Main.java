package eg.cargo;
import android.app.*; import android.os.*; import android.webkit.*; import android.content.*; import android.net.Uri; import android.database.Cursor; import android.database.sqlite.*; import android.security.keystore.*; import javax.crypto.*; import javax.crypto.spec.*; import java.security.*; import android.util.Base64;
public class Main extends Activity {
  WebView w; SQLiteDatabase db;
  public void onCreate(Bundle b){ super.onCreate(b);
    getWindow().getDecorView().setBackgroundColor(0xff0a120f);
    db=openOrCreateDatabase("cargo.db",0,null); db.execSQL("CREATE TABLE IF NOT EXISTS store(id INTEGER PRIMARY KEY, data TEXT)");
    w=new WebView(this); w.setVerticalScrollBarEnabled(false); w.setHorizontalScrollBarEnabled(false); w.setOverScrollMode(2);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setGeolocationEnabled(true); s.setDomStorageEnabled(true);
    w.addJavascriptInterface(this,"Native");
    w.setWebChromeClient(new WebChromeClient(){ public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback c){c.invoke(o,true,false);} });
    w.setWebViewClient(new WebViewClient(){ public boolean shouldOverrideUrlLoading(WebView v,String u){ if(u.startsWith("file:///android_asset/"))return false;
      try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(u)));}catch(Exception e){} return true; } });
    w.loadUrl("file:///android_asset/index.html"); setContentView(w); }
  @JavascriptInterface public void reload(){ runOnUiThread(new Runnable(){public void run(){ w.reload(); }}); }
  public void onBackPressed(){ w.evaluateJavascript("back()",new ValueCallback<String>(){public void onReceiveValue(String r){ if(!"true".equals(r)) finish(); }}); }
  @JavascriptInterface public void remind(String id,String at,String text){ Rem.schedule(this,id,Long.parseLong(at),text);
    runOnUiThread(new Runnable(){public void run(){ if(Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0) requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},2); }}); }
  @JavascriptInterface public void cancel(String id){ Rem.cancel(this,id); }
  SecretKey key()throws Exception{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);KeyStore.Entry e=ks.getEntry("cargo_keys",null);if(e!=null)return((KeyStore.SecretKeyEntry)e).getSecretKey();KeyGenerator g=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");g.init(new KeyGenParameterSpec.Builder("cargo_keys",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());return g.generateKey();}
  @JavascriptInterface public String get(String k){try{String s=getSharedPreferences("cargo_secure",0).getString(k,"");if(s.isEmpty())return"";String[] p=s.split("\\|",-1);Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(p[0],0)));return new String(c.doFinal(Base64.decode(p[1],0)),"UTF-8");}catch(Exception e){return"";}}
  @JavascriptInterface public boolean put(String k,String v){try{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());byte[] iv=c.getIV(),enc=c.doFinal(v.getBytes("UTF-8"));getSharedPreferences("cargo_secure",0).edit().putString(k,Base64.encodeToString(iv,0)+"|"+Base64.encodeToString(enc,0)).commit();return true;}catch(Exception e){return false;}}
  @JavascriptInterface public String load(){ Cursor c=db.rawQuery("SELECT data FROM store WHERE id=1",null); String r=c.moveToFirst()?c.getString(0):""; c.close(); return r; }
  @JavascriptInterface public void save(String d){ db.execSQL("INSERT OR REPLACE INTO store VALUES(1,?)",new Object[]{d}); }
  @JavascriptInterface public void locate(){ runOnUiThread(new Runnable(){public void run(){
    if(checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")!=0 && checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION")!=0)
      requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION"},1);
    else w.evaluateJavascript("geo()",null); }}); }
  public void onRequestPermissionsResult(int c,String[] p,int[] g){ if(c!=1)return; boolean ok=false; for(int x:g) ok|=x==0; w.evaluateJavascript(ok?"geo()":"denied()",null); }
}
