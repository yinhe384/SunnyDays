package cn.qingri.calendar;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

final class Recurrence {
    static LocalDate next(LocalDate start, String pattern, List<String> dates, LocalDate from){
        if(dates!=null){
            int i=Collections.binarySearch(dates,from.toString());
            if(i<0)i=-i-1;
            return i<dates.size()?LocalDate.parse(dates.get(i)):null;
        }
        if(!start.isBefore(from))return start;
        switch(pattern){
            case "day":return from;
            case "week":return from.plusDays((start.getDayOfWeek().getValue()-from.getDayOfWeek().getValue()+7)%7);
            case "month":{
                long n=ChronoUnit.MONTHS.between(YearMonth.from(start),YearMonth.from(from));
                LocalDate d=start.plusMonths(n);return d.isBefore(from)?start.plusMonths(n+1):d;
            }
            case "year":{
                int n=from.getYear()-start.getYear();
                LocalDate d=start.plusYears(n);return d.isBefore(from)?start.plusYears(n+1):d;
            }
            default:return null;
        }
    }
    static long score(LocalDate today,LocalDate date,boolean pinned,boolean holiday){
        if(pinned)return Long.MIN_VALUE;
        long n=ChronoUnit.DAYS.between(today,date);
        return (holiday?1000000:0)+(n<0?200000:0)+Math.abs(n);
    }
}
