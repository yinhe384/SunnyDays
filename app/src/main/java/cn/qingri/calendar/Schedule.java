package cn.qingri.calendar;

import android.app.*;
import android.content.*;
import android.util.Log;
import org.json.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;

public class Schedule extends BroadcastReceiver {
    static final String CHANNEL="important-days";
    static final ExecutorService WORKER=Executors.newSingleThreadExecutor();
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("qingri",Context.MODE_PRIVATE);}
    static boolean enabled(Context c){
        NotificationManager n=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=n.getNotificationChannel(CHANNEL);
        return n.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
    }
    static synchronized boolean save(Context c,String data,String rules){
        SharedPreferences p=prefs(c);
        if(data.equals(p.getString("data",""))&&rules.equals(p.getString("rules","")))return true;
        return p.edit().putString("data",data).putString("rules",rules).commit();
    }
    static void enqueue(Context c){
        Context app=c.getApplicationContext();
        WORKER.execute(()->refresh(app));
    }
    @Override public void onReceive(Context c,Intent intent){
        PendingResult result=goAsync();
        WORKER.execute(()->{try{handleDelay(c,intent);refresh(c);}finally{result.finish();}});
    }
    static PendingIntent launch(Context c){
        return PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private static PendingIntent delayIntent(Context c,String id,String date,boolean deliver){
        Intent i=new Intent(c,Schedule.class).setAction((deliver?"later.":"snooze.")+id)
          .putExtra("habitId",id).putExtra("date",date);
        return PendingIntent.getBroadcast(c,3,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private static void handleDelay(Context c,Intent i){
        String id=i.getStringExtra("habitId");
        if(id==null)return;
        String date=i.getStringExtra("date");
        if(!LocalDate.now().toString().equals(date))return;
        if(("snooze."+id).equals(i.getAction())){
            c.getSystemService(NotificationManager.class).cancel(id,1);
            c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,
              System.currentTimeMillis()+900000L,delayIntent(c,id,date,true));
        }else if(("later."+id).equals(i.getAction())){
            try{
                JSONArray rules=new JSONObject(prefs(c).getString("rules","{}")).getJSONArray("rules");
                for(int j=0;j<rules.length();j++){
                    JSONObject h=rules.getJSONObject(j);
                    if(id.equals(h.optString("id"))&&h.optInt("alarm",-1)>=0&&HabitWidget.notifyOn(h,LocalDate.now())
                        &&!HabitWidget.contains(h.optJSONArray("done"),date)){
                        post(c,id,h.getString("title"),LocalDate.now(),h.getString("time"));
                    }
                }
            }catch(JSONException ignored){}
        }
    }
    static void post(Context c,String id,String title,LocalDate d,String time){
        if(!enabled(c))return;
        boolean habit=id.startsWith("u");
        Notification.Builder builder=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.status).setContentTitle(title)
            .setContentText(d.format(DateTimeFormatter.ofPattern("M月d日"))+"  "+time+(habit?" · 点击记录习惯":" · 点击查看晴日历"))
            .setContentIntent(habit?HabitWidget.open(c,id):launch(c)).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(Notification.CATEGORY_REMINDER);
        if(habit)builder.addAction(R.drawable.status,"15 分钟后提醒",delayIntent(c,id,d.toString(),false));
        Notification n=builder.build();
        try{c.getSystemService(NotificationManager.class).notify(id,1,n);}catch(SecurityException ignored){}
    }
    // Track the previously scheduled instant to distinguish delayed delivery from newly added past dates.
    static synchronized void refresh(Context c){
      try{
        SharedPreferences p=prefs(c);
        JSONObject config=new JSONObject(p.getString("rules","{}"));
        JSONArray rules=config.optJSONArray("rules");
        String pin=config.optString("pin");
        long now=System.currentTimeMillis();
        ZoneId zone=ZoneId.systemDefault();
        LocalDate today=Instant.ofEpochMilli(now).atZone(zone).toLocalDate();
        JSONObject pending=new JSONObject(p.getString("pending","{}")), future=new JSONObject();
        String title="晴日历",count="添加日子",subtitle="点击打开";
        long best=Long.MAX_VALUE,earliest=Long.MAX_VALUE;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"日程、习惯与倒数日提醒",NotificationManager.IMPORTANCE_HIGH));
        Set<String> habitIds=new HashSet<>();
        for(int i=0;rules!=null&&i<rules.length();i++){
            JSONObject e=rules.getJSONObject(i);
            String id=e.getString("id"),name=e.getString("title"),repeat=e.getString("repeat");
            LocalDate start=LocalDate.parse(e.getString("date"));
            List<String> series=null;JSONArray a=e.optJSONArray("dates");
            if(a!=null){series=new ArrayList<>();for(int j=0;j<a.length();j++)series.add(a.getString(j));}
            if("day".equals(e.getString("type"))&&(!id.startsWith("h")||id.equals(pin))){
                LocalDate d=Recurrence.next(start,repeat,series,today);
                if(d==null)d=start;
                long score=Recurrence.score(today,d,pin.equals(id),id.startsWith("h"));
                if(score<best){
                    best=score;long n=ChronoUnit.DAYS.between(today,d);
                    title=name;count=n==0?"今天":Math.abs(n)+(n>0?" 天后":" 天前");
                    subtitle=d.format(DateTimeFormatter.ofPattern("yyyy年M月d日 E",Locale.CHINA));
                }
            }
            if("habit".equals(e.optString("type"))&&e.optInt("alarm",-1)>=0&&!HabitWidget.contains(e.optJSONArray("done"),today.toString()))habitIds.add(id);
            int before=e.getInt("alarm");
            if(before<0)continue;
            String time=e.getString("time");
            Set<String> done=new HashSet<>();
            JSONArray completed=e.optJSONArray("done");
            if(completed!=null)for(int j=0;j<completed.length();j++)done.add(completed.getString(j));
            LocalDate cursor=today.minusDays(1);
            while(true){
                LocalDate d=Recurrence.next(start,repeat,series,cursor);
                if(d==null||d.getYear()>2100)break;
                cursor=d.plusDays(1);
                if(done.contains(d.toString()))continue;
                if("habit".equals(e.optString("type"))&&!HabitWidget.notifyOn(e,d))continue;
                long at=d.atTime(LocalTime.parse(time)).atZone(zone).minusMinutes(before).toInstant().toEpochMilli();
                if(at<=now){
                    if(pending.optLong(id,-1)==at&&now-at<86400000L)post(c,id,name,d,time);
                    continue;
                }
                future.put(id,at);earliest=Math.min(earliest,at);break;
            }
        }
        for(android.service.notification.StatusBarNotification note:nm.getActiveNotifications()){
            String tag=note.getTag();
            if(tag!=null&&tag.startsWith("u")&&!habitIds.contains(tag))nm.cancel(tag,1);
        }
        if(!pending.toString().equals(future.toString()))p.edit().putString("pending",future.toString()).commit();
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,1,new Intent(c,Schedule.class).setAction("cn.qingri.ALARM"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        if(earliest==Long.MAX_VALUE)am.cancel(pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,earliest,pi);
        HabitWidget.update(c,rules,today);
        DayWidget.render(c,title,count,subtitle);
      }catch(Exception e){Log.e("Qingri","Could not refresh reminders",e);}
    }
}
