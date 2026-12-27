package cn.qingri.calendar;

import android.content.ContentResolver;
import android.graphics.*;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import java.io.*;

final class CoverPhoto {
    // Keep just a small, metadata-free centre crop in the offline backup.
    static String read(ContentResolver resolver, Uri uri) throws IOException {
        Bitmap source;
        if(Build.VERSION.SDK_INT>=28){
            source=ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver,uri),(decoder,info,src)->{
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int w=info.getSize().getWidth(), h=info.getSize().getHeight();
                int factor=Math.max(1,(Math.max(w,h)+1599)/1600);
                decoder.setTargetSampleSize(factor);
            });
        }else{
            BitmapFactory.Options o=new BitmapFactory.Options();
            o.inJustDecodeBounds=true;
            try(InputStream in=resolver.openInputStream(uri)){BitmapFactory.decodeStream(in,null,o);}
            o.inJustDecodeBounds=false;o.inSampleSize=1;
            while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>1800)o.inSampleSize*=2;
            try(InputStream in=resolver.openInputStream(uri)){source=BitmapFactory.decodeStream(in,null,o);}
        }
        if(source==null)throw new IOException();
        Bitmap thumb=Bitmap.createBitmap(800,400,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(thumb);
        float scale=Math.max(800f/source.getWidth(),400f/source.getHeight());
        float w=source.getWidth()*scale,h=source.getHeight()*scale;
        canvas.drawBitmap(source,null,new RectF(400-w/2,200-h/2,400+w/2,200+h/2),new Paint(Paint.FILTER_BITMAP_FLAG));
        source.recycle();
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        for(int quality=84;quality>=36;quality-=12){
            out.reset();
            thumb.compress(Bitmap.CompressFormat.JPEG,quality,out);
            if(out.size()<150000)break;
        }
        thumb.recycle();
        if(out.size()>=160000)throw new IOException();
        return "data:image/jpeg;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
    }
}
