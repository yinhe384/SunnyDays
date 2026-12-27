package cn.qingri.calendar;

import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import org.json.*;
import java.io.*;
import java.time.LocalDate;

// Only copy known data columns from the user's selected offline Loop backup.
final class LoopReader {
    static String read(File file) throws Exception {
        try(DataInputStream in=new DataInputStream(new FileInputStream(file))){
            byte[] sig=new byte[16];in.readFully(sig);
            if(!"SQLite format 3\0".equals(new String(sig,"US-ASCII")))throw new IOException();
        }
        JSONArray out=new JSONArray();
        try(SQLiteDatabase db=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READONLY|SQLiteDatabase.NO_LOCALIZED_COLLATORS)){
            try(Cursor c=db.rawQuery("SELECT count(*) FROM sqlite_master WHERE type='table' AND lower(name) IN ('habits','repetitions')",null)){
                if(!c.moveToFirst()||c.getInt(0)!=2)throw new IOException();
            }
            try(Cursor c=db.rawQuery("SELECT id,uuid,name,question,description,archived,color,type,target_type,target_value,unit,freq_num,freq_den,reminder_hour,reminder_min,reminder_days FROM Habits ORDER BY position,id LIMIT 501",null)){
                int records=0;
                while(c.moveToNext()){
                    if(out.length()>=500)throw new IOException();
                    JSONObject o=new JSONObject();
                    for(int i=0;i<c.getColumnCount();i++){
                        if(c.isNull(i))continue;
                        String key=c.getColumnName(i).toLowerCase(java.util.Locale.ROOT);
                        if(c.getType(i)==Cursor.FIELD_TYPE_INTEGER)o.put(key,c.getLong(i));
                        else if(c.getType(i)==Cursor.FIELD_TYPE_FLOAT)o.put(key,c.getDouble(i));
                        else o.put(key,c.getString(i));
                    }
                    JSONArray log=new JSONArray();
                    try(Cursor r=db.rawQuery("SELECT timestamp,value,notes FROM Repetitions WHERE habit=? ORDER BY timestamp",new String[]{c.getString(0)})){
                        while(r.moveToNext()){
                            if(++records>100000)throw new IOException();
                            long ms=r.getLong(0);
                            String date=LocalDate.ofEpochDay(Math.floorDiv(ms,86400000L)).toString();
                            log.put(new JSONArray().put(date).put(r.getLong(1)).put(r.isNull(2)?"":r.getString(2)));
                        }
                    }
                    o.put("records",log);out.put(o);
                }
            }
        }
        String text=out.toString();
        if(text.length()>10000000)throw new IOException();
        return text;
    }
}
