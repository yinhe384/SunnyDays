package cn.qingri.calendar;
import android.content.Context;
import android.content.res.Configuration;
import android.os.Build;
import android.R.color;
import org.json.*;
import java.util.Locale;

final class Monet {
    static boolean night(Context c){
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
    }
    static int page(Context c,boolean dark){
        if(Build.VERSION.SDK_INT<31)return dark?0xff151419:0xfffaf8ff;
        return c.getColor(dark?color.system_neutral1_900:color.system_neutral1_10);
    }
    static int paper(Context c,boolean dark){
        if(Build.VERSION.SDK_INT<31)return dark?0xff23222a:0xffffffff;
        return c.getColor(dark?color.system_neutral2_800:color.system_neutral1_0);
    }
    static String hex(int value){return String.format(Locale.ROOT,"#%06x",value&0xffffff);}
    static String palette(Context c,boolean d){
        if(Build.VERSION.SDK_INT<31)return "";
        try{
            return new JSONObject()
                .put("bg",hex(page(c,d))).put("paper",hex(paper(c,d)))
                .put("ink",hex(c.getColor(d?color.system_neutral1_50:color.system_neutral1_900)))
                .put("muted",hex(c.getColor(d?color.system_neutral2_200:color.system_neutral2_600)))
                .put("line",hex(c.getColor(d?color.system_neutral2_700:color.system_neutral2_100)))
                .put("accent",hex(c.getColor(d?color.system_accent1_200:color.system_accent1_600)))
                .put("onAccent",hex(c.getColor(d?color.system_accent1_800:color.system_accent1_0)))
                .put("tint",hex(c.getColor(d?color.system_accent1_700:color.system_accent1_100)))
                .put("onTint",hex(c.getColor(d?color.system_accent1_100:color.system_accent1_900)))
                .put("secondary",hex(c.getColor(d?color.system_accent2_700:color.system_accent2_100)))
                .put("onSecondary",hex(c.getColor(d?color.system_accent2_100:color.system_accent2_900)))
                .put("tertiary",hex(c.getColor(d?color.system_accent3_700:color.system_accent3_100)))
                .put("onTertiary",hex(c.getColor(d?color.system_accent3_100:color.system_accent3_900)))
                .toString();
        }catch(JSONException ex){return "";}
    }
}
