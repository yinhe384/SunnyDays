package cn.qingri.calendar;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;

public class DayWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){
        PendingResult result=goAsync();
        Schedule.WORKER.execute(()->{try{Schedule.refresh(c);}finally{result.finish();}});
    }
    static void render(Context c,String title,String count,String date){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        ComponentName component=new ComponentName(c,DayWidget.class);
        if(m.getAppWidgetIds(component).length==0)return;
        RemoteViews views=new RemoteViews(c.getPackageName(),R.layout.day_widget);
        views.setTextViewText(R.id.title,title);
        views.setTextViewText(R.id.count,count);
        views.setTextViewText(R.id.date,date);
        views.setOnClickPendingIntent(R.id.root,Schedule.launch(c));
        m.updateAppWidget(component,views);
    }
}
