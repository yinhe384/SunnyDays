package cn.qingri.calendar;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.os.*;
import android.provider.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;

public class MainActivity extends Activity {
    private static final String BASE="https://qingri.invalid/";
    private WebView web;
    private FrameLayout frame;
    private boolean ready;
    private File pending;
    private static final int EXPORT=11, IMPORT=12, NOTIFY=13, PHOTO=14, LOOP=15;
    private static final Set<String> FILES=new HashSet<>(Arrays.asList("index.html","art.js","model.js","pickers.js","habit-model.js","habits.js","app.js","dates.js","style.css"));
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        frame=new FrameLayout(this);
        boolean dark=Monet.night(this);
        try{
            String theme=new JSONObject(Schedule.prefs(this).getString("data","{}")).optString("theme","auto");
            if(!theme.equals("auto"))dark=theme.equals("dark");
        }catch(JSONException ignored){}
        web=new WebView(this);
        web.setBackgroundColor(Monet.page(this,dark));frame.setBackgroundColor(Monet.page(this,dark));
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        if(Build.VERSION.SDK_INT>=35){
            frame.setOnApplyWindowInsetsListener((v,insets)->{
                Insets b=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                String url=r.getUrl().toString();
                if(url.startsWith(BASE)){
                    String name=url.substring(BASE.length());
                    if(FILES.contains(name))try{
                        String mime=name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":"text/html";
                        return new WebResourceResponse(mime,"utf-8",getAssets().open(name));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView v,String url){ready=true;frame.invalidate();openHabit(getIntent());}
        });
        web.addJavascriptInterface(new Bridge(),"Android");
        // Keep the system launch surface until the first real page is ready.
        final long deadline=SystemClock.uptimeMillis()+1500;
        frame.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener(){
            public boolean onPreDraw(){
                if(!ready && SystemClock.uptimeMillis()<deadline)return false;
                frame.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        frame.postDelayed(frame::invalidate,1500);
        web.loadUrl(BASE+"index.html");
    }
    private void openHabit(Intent intent){
        if(!ready||intent==null)return;
        String id=intent.getStringExtra("habitId");
        if(id==null||(!id.isEmpty()&&!id.matches("u[a-zA-Z0-9_-]{1,60}")))return;
        intent.removeExtra("habitId");
        js("openHabitLink("+JSONObject.quote(id)+")");
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);openHabit(intent);
    }
    private void js(String code){if(ready&&!isDestroyed())web.evaluateJavascript(code,null);}
    private void message(String text){runOnUiThread(()->Toast.makeText(this,text,Toast.LENGTH_SHORT).show());}
    @Override protected void onResume(){super.onResume();js("refresh()");}
    @Override public void onBackPressed(){
        if(!ready){finish();return;}
        web.evaluateJavascript("typeof back==='function' && back()",r->{if(!"true".equals(r))moveTaskToBack(true);});
    }
    @Override protected void onDestroy(){frame.removeView(web);web.destroy();super.onDestroy();}
    private void permission(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},NOTIFY);
        else if(!Schedule.enabled(this))message("通知已关闭，请在提醒中心开启");
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] result){
        super.onRequestPermissionsResult(code,p,result);
        if(code==NOTIFY&&!Schedule.enabled(this))message("未获得通知权限，请在提醒中心开启");
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration config){
        super.onConfigurationChanged(config);js("appearance()");
    }
    public final class Bridge {
        @JavascriptInterface public boolean night(){return Monet.night(MainActivity.this);}
        @JavascriptInterface public String palette(boolean dark){return Monet.palette(MainActivity.this,dark);}
        @JavascriptInterface public void photo(){
            runOnUiThread(()->{
                try{
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),PHOTO);
                }catch(Exception e){message("无法打开图片选择器");}
            });
        }
        @JavascriptInterface public String load(){return Schedule.prefs(MainActivity.this).getString("data","");}
        @JavascriptInterface public boolean store(String data,String rules,boolean request){
            Context ctx=MainActivity.this;
            boolean ok=Schedule.save(ctx,data,rules);
            if(ok){
                Schedule.enqueue(ctx);
                if(request)runOnUiThread(MainActivity.this::permission);
            }
            return ok;
        }
        @JavascriptInterface public boolean enabled(){return Schedule.enabled(MainActivity.this);}
        @JavascriptInterface public void notifications(){
            runOnUiThread(()->{
                try{startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));}
                catch(Exception e){permission();}
            });
        }
        @JavascriptInterface public void bars(boolean dark){
            runOnUiThread(()->{
                int bg=Monet.page(MainActivity.this,dark);
                frame.setBackgroundColor(bg);web.setBackgroundColor(bg);
                Window w=getWindow();w.setStatusBarColor(bg);w.setNavigationBarColor(Monet.paper(MainActivity.this,dark));
                if(Build.VERSION.SDK_INT>=30){
                    int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    if(w.getInsetsController()!=null)w.getInsetsController().setSystemBarsAppearance(dark?0:mask,mask);
                }else w.getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            });
        }
        @JavascriptInterface public void insert(String json){
            runOnUiThread(()->{
                try{
                    JSONObject o=new JSONObject(json);
                    LocalDate date=LocalDate.parse(o.getString("date"));
                    String time=o.optString("time"),end=o.optString("end");
                    boolean all=time.isEmpty();
                    ZoneId zone=all?ZoneOffset.UTC:ZoneId.systemDefault();
                    ZonedDateTime from=date.atTime(all?LocalTime.MIDNIGHT:LocalTime.parse(time)).atZone(zone);
                    ZonedDateTime to=all?from.plusDays(1):end.isEmpty()?from.plusHours(1):date.atTime(LocalTime.parse(end)).atZone(zone);
                    Intent intent=new Intent(Intent.ACTION_INSERT,CalendarContract.Events.CONTENT_URI)
                        .putExtra(CalendarContract.Events.TITLE,o.getString("title"))
                        .putExtra(CalendarContract.Events.EVENT_LOCATION,o.optString("place"))
                        .putExtra(CalendarContract.Events.DESCRIPTION,o.optString("note"))
                        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,from.toInstant().toEpochMilli())
                        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME,to.toInstant().toEpochMilli())
                        .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY,all);
                    startActivity(intent);
                }catch(Exception e){message("未找到可添加日程的系统日历");}
            });
        }
        @JavascriptInterface public void exportFile(String name,String data,String mime){
            try{
                pending=new File(getCacheDir(),"export.tmp");
                try(OutputStream out=new FileOutputStream(pending)){out.write(data.getBytes(StandardCharsets.UTF_8));}
                runOnUiThread(()->{
                    try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name),EXPORT);}
                    catch(Exception e){message("无法打开系统文件选择器");}
                });
            }catch(IOException e){message("写入失败");}
        }
        @JavascriptInterface public void importLoop(){
            runOnUiThread(()->{
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),LOOP);}
                catch(Exception e){message("无法打开系统文件选择器");}
            });
        }
        @JavascriptInterface public void importFile(){
            runOnUiThread(()->{
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),IMPORT);}
                catch(Exception e){message("无法打开系统文件选择器");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        new Thread(()->{
            try{
                if(code==LOOP){
                    File source=File.createTempFile("loop-backup-",".db",getCacheDir());
                    try{
                        try(InputStream in=getContentResolver().openInputStream(data.getData());FileOutputStream out=new FileOutputStream(source)){copy(in,out,32000000);}
                        String json=LoopReader.read(source);
                        runOnUiThread(()->js("receiveLoop("+JSONObject.quote(json)+")"));
                    }finally{source.delete();}
                }else if(code==PHOTO){
                    String photo=CoverPhoto.read(getContentResolver(),data.getData());
                    runOnUiThread(()->js("receivePhoto("+JSONObject.quote(photo)+")"));
                }else if(code==EXPORT){
                    File f=new File(getCacheDir(),"export.tmp");
                    try(InputStream in=new FileInputStream(f);OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){copy(in,out,64000000);}
                    f.delete();message("导出成功");
                }else if(code==IMPORT){
                    ByteArrayOutputStream out=new ByteArrayOutputStream();
                    try(InputStream in=getContentResolver().openInputStream(data.getData())){copy(in,out,24000000);}
                    String text=out.toString("UTF-8");
                    runOnUiThread(()->js("importData("+JSONObject.quote(text)+")"));
                }
            }catch(Exception e){message(code==LOOP?"请选用 Loop 2.3.2 导出的完整数据库备份":"无法读写文件，请检查文件格式、大小和存储空间");}
        }).start();
    }
    private static void copy(InputStream in,OutputStream out,int max)throws IOException{
        int total=0,n;byte[] buf=new byte[16384];
        while((n=in.read(buf))!=-1){total+=n;if(total>max)throw new IOException();out.write(buf,0,n);}
    }
}
