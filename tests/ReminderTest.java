package cn.qingri.calendar;
import java.time.LocalDate;
import java.util.Arrays;
public class ReminderTest {
    static void check(String start,String type,String current,String expected){
        LocalDate actual=Recurrence.next(LocalDate.parse(start),type,null,LocalDate.parse(current));
        if(!String.valueOf(actual).equals(expected))throw new AssertionError(actual);
    }
    public static void main(String[] args){
        check("2026-12-27","week","2026-12-29","2027-01-03");
        check("2024-02-29","year","2027-02-20","2027-02-28");
        check("2025-01-31","month","2026-02-01","2026-02-28");
        check("2025-01-31","month","2026-03-01","2026-03-31");
        check("2026-12-31","day","2027-01-01","2027-01-01");
        check("2026-12-31","none","2027-01-01","null");
        LocalDate d=LocalDate.parse("2026-02-17");
        if(!Recurrence.next(d,"lunar",Arrays.asList("2026-02-17","2027-02-06"),d.plusDays(1)).toString().equals("2027-02-06"))throw new AssertionError();
        if(Recurrence.score(d,d.plusDays(4),false,false)>=Recurrence.score(d,d,false,true))throw new AssertionError();
        System.out.println("Native recurrence and widget priority passed.");
    }
}
