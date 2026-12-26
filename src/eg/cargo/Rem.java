package eg.cargo;
import android.app.*; import android.content.*; import android.os.Build;
public class Rem extends BroadcastReceiver {
  static SharedPreferences sp(Context c){ return c.getSharedPreferences("rem",0); }
  static PendingIntent pi(Context c,String id,String text){
    Intent i=new Intent(c,Rem.class).setAction("eg.cargo.REM."+id).putExtra("text",text);
    return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|67108864); }
  static void schedule(Context c,String id,long at,String text){
    sp(c).edit().putString(id,at+"|"+text).apply();
    ((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).set(AlarmManager.RTC_WAKEUP,at,pi(c,id,text)); }
  static void cancel(Context c,String id){ sp(c).edit().remove(id).apply();
    ((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).cancel(pi(c,id,"")); }
  public void onReceive(Context c,Intent in){
    String a=in.getAction()==null?"":in.getAction();
    if(!a.startsWith("eg.cargo.REM.")){ // boot or update: reschedule
      for(java.util.Map.Entry<String,?> e:sp(c).getAll().entrySet()){ String[] p=String.valueOf(e.getValue()).split("\\|",2);
        schedule(c,e.getKey(),Long.parseLong(p[0]),p[1]); } return; }
    String id=a.substring(13), text=in.getStringExtra("text"); sp(c).edit().remove(id).apply();
    NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
    Notification.Builder b=new Notification.Builder(c).setSmallIcon(c.getResources().getIdentifier("bell","drawable",c.getPackageName()))
      .setContentTitle("CAR GO: موعد مراجعة الزيت").setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
      .setContentIntent(PendingIntent.getActivity(c,0,new Intent(c,Main.class),67108864));
    if(Build.VERSION.SDK_INT>=26) try{ Class<?> ch=Class.forName("android.app.NotificationChannel");
      Object o=ch.getConstructor(String.class,CharSequence.class,int.class).newInstance("rem","تذكير الزيت",3);
      NotificationManager.class.getMethod("createNotificationChannel",ch).invoke(nm,o);
      Notification.Builder.class.getMethod("setChannelId",String.class).invoke(b,"rem"); }catch(Exception e){}
    nm.notify(id.hashCode(),b.build()); }
}
