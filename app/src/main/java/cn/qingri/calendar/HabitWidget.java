package cn.qingri.calendar;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import org.json.*;

public class HabitWidget extends DayWidget {
    static PendingIntent open(Context c,String id){
        Intent intent=new Intent(c,MainActivity.class).setAction("cn.qingri.HABIT."+id)
            .putExtra("habitId",id).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c,2,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static boolean contains(JSONArray a,Object item){
        for(int i=0;a!=null&&i<a.length();i++)if(item.equals(a.opt(i)))return true;
        return false;
    }
    static boolean planned(JSONObject rule,LocalDate date){
        int wd=date.getDayOfWeek().getValue()%7;
        long distance=ChronoUnit.DAYS.between(LocalDate.parse(rule.optString("date")),date);
        return distance>=0&&distance%rule.optInt("interval",1)==0&&contains(rule.optJSONArray("days"),wd);
    }
    static boolean notifyOn(JSONObject rule,LocalDate date){
        return planned(rule,date)&&contains(rule.optJSONArray("notifyDays"),date.getDayOfWeek().getValue()%7);
    }
    static void update(Context c,JSONArray rules,LocalDate date){
        AppWidgetManager wm=AppWidgetManager.getInstance(c);
        ComponentName component=new ComponentName(c,HabitWidget.class);
        if(wm.getAppWidgetIds(component).length==0)return;
        int n=0,done=0;String first="",id="";
        for(int i=0;rules!=null&&i<rules.length();i++){
            JSONObject h=rules.optJSONObject(i);
            if(h==null||!"habit".equals(h.optString("type"))||!planned(h,date)||contains(h.optJSONArray("skips"),date.toString()))continue;
            n++;
            if(contains(h.optJSONArray("done"),date.toString()))done++;
            else if(first.isEmpty()){first=h.optString("title");id=h.optString("id");}
        }
        RemoteViews rv=new RemoteViews(c.getPackageName(),R.layout.habit_widget);
        rv.setTextViewText(R.id.title,"今日习惯");
        rv.setTextViewText(R.id.count,n==0?"暂无安排":done+" / "+n+" 项");
        rv.setTextViewText(R.id.date,n==0?"点击查看习惯":done==n?"今日全部完成":"打卡 · "+first);
        rv.setOnClickPendingIntent(R.id.root,open(c,id));
        wm.updateAppWidget(component,rv);
    }
}
