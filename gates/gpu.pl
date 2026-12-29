# gpu.pl SECS NAME: runs ./NAME under an alarm of SECS, its output in NAME.out,
# and prints its exit code and its seconds. A GPU program can hang in the
# kernel as it exits, where no signal ends it, and a shell would wait for it as
# long as the shard has: 5 s after the alarm this sends SIGKILL, and 5 s later
# it prints "stuck" and leaves the program behind. The output goes to a file
# because a program left behind would keep the session's pipe open.
use POSIX ":sys_wait_h";
use Time::HiRes qw(time sleep);
my ($secs, $name) = @ARGV;
my $from = time;
my $pid = fork;
if ($pid == 0) {
  open STDOUT, ">", "$name.out";
  open STDERR, ">&STDOUT";
  alarm $secs;
  exec "./$name";
  exit 127;
}
until (waitpid($pid, WNOHANG)) {
  sleep 0.01;
  my $late = time - $from - $secs;
  kill "KILL", $pid if $late > 5;
  if ($late > 10) {
    printf "stuck %.2f\n", time - $from;
    exit;
  }
}
my $code = $? & 127 ? 128 + ($? & 127) : $? >> 8;
printf "%d %.2f\n", $code, time - $from;
