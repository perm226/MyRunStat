package app.runlocal.offline;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;

public class Main extends Activity {
    private SQLiteDatabase database;
    private WebView browser;
    private ValueCallback<Uri[]> picker;
    private String pending;
    private static final String ROOT="https://appassets.androidplatform.net/";

    public final class Storage {
        @JavascriptInterface public String load(){
            StringBuilder result=new StringBuilder("[");
            try(Cursor cursor=database.rawQuery("SELECT data FROM journal ORDER BY id",null)){
                while(cursor.moveToNext()){
                    if(result.length()>1)result.append(',');
                    result.append(cursor.getString(0));
                }
            }
            return result.append(']').toString();
        }
        @JavascriptInterface public boolean save(String data){
            try{
                JSONArray records=new JSONArray(data);
                database.beginTransaction();
                try{
                    database.delete("journal",null,null);
                    for(int index=0;index<records.length();index++){
                        database.execSQL("INSERT INTO journal(data) VALUES(?)",new Object[]{records.getJSONObject(index).toString()});
                    }
                    database.setTransactionSuccessful();
                }finally{database.endTransaction();}
                return true;
            }catch(Exception error){return false;}
        }
        @JavascriptInterface public void landscape(boolean on){
            runOnUiThread(()->{
                setRequestedOrientation(on?ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                getWindow().getDecorView().setSystemUiVisibility(on?View.SYSTEM_UI_FLAG_FULLSCREEN:0);
            });
        }
        @JavascriptInterface public void exportFile(String data,boolean json){
            runOnUiThread(()->{
                pending=data;
                Intent request=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(json?"application/json":"text/csv").putExtra(Intent.EXTRA_TITLE,json?"RunLocal.json":"RunLocal.csv");
                request.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
                startActivityForResult(request,2);
            });
        }
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff103e37);
        database=openOrCreateDatabase("runs.db",MODE_PRIVATE,null);
        database.execSQL("CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY,data TEXT NOT NULL)");
        browser=new WebView(this);
        setContentView(browser);
        WebSettings settings=browser.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        browser.addJavascriptInterface(new Storage(),"Device");
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                String url=request.getUrl().toString();
                if(url.startsWith(ROOT)){
                    String file=request.getUrl().getLastPathSegment();
                    if(file==null)file="index.html";
                    String mime=file.endsWith(".html")?"text/html":file.endsWith(".js")?"application/javascript":file.endsWith(".png")?"image/png":"application/octet-stream";
                    try{return new WebResourceResponse(mime,null,getAssets().open(file));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        browser.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=result;
                Intent request=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                request.setType(params.getAcceptTypes().length>0 && params.getAcceptTypes()[0].startsWith("image")?"image/*":"*/*");
                request.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
                startActivityForResult(request,1);
                return true;
            }
        });
        browser.loadUrl(ROOT+"index.html");
    }
    @Override protected void onActivityResult(int code,int status,Intent result){
        super.onActivityResult(code,status,result);
        Uri uri=status==RESULT_OK && result!=null?result.getData():null;
        if(uri!=null && !"content".equals(uri.getScheme()))uri=null;
        if(code==1 && picker!=null){
            picker.onReceiveValue(uri==null?null:new Uri[]{uri});
            picker=null;
        }
        if(code==2 && pending!=null){
            if(uri!=null){
                try(OutputStream output=getContentResolver().openOutputStream(uri,"wt")){
                    output.write(pending.getBytes(StandardCharsets.UTF_8));
                    Toast.makeText(this,"บันทึกไฟล์แล้ว",Toast.LENGTH_SHORT).show();
                }catch(Exception error){Toast.makeText(this,"บันทึกไฟล์ไม่ได้",Toast.LENGTH_LONG).show();}
            }
            pending=null;
        }
    }
    @Override public void onBackPressed(){
        browser.evaluateJavascript("(()=>{const box=[viewer,full,editor].find(item=>item.open);if(box)box.close();return !!box})()",value->{
            if(!"true".equals(value))moveTaskToBack(true);
        });
    }
}
