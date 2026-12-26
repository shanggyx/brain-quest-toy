#!/bin/sh
# Read-only Linux/Docker capacity snapshot. No sudo, container exec, names,
# addresses, logs, environment variables, bind paths or service changes.
set -u
export LC_ALL=C
printf 'kernel/arch '; uname -sm
if [ -e /.dockerenv ] || [ -e /run/.containerenv ]; then
  echo 'container marker detected: do not treat this as host capacity'
fi
printf 'logical CPUs '; nproc
grep -m1 -E 'model name|Hardware' /proc/cpuinfo || :
grep -E 'MemTotal:|MemAvailable:|SwapTotal:|SwapFree:' /proc/meminfo
printf 'load averages '; cut -d' ' -f1-3 /proc/loadavg
df -Pk / | awk 'NR==2 {print "root disk KiB total/available",$2,$4}'
for name in cpu.max memory.max memory.current pids.max cpu/cpu.cfs_quota_us cpu/cpu.cfs_period_us memory/memory.limit_in_bytes; do
  file="/sys/fs/cgroup/$name"
  if [ -r "$file" ]; then printf '%s ' "$name"; cat "$file"; fi
done
if command -v vmstat >/dev/null 2>&1; then
  echo 'vmstat (3 one-second intervals)'; vmstat 1 4
fi
if [ -S /var/run/docker.sock ] && command -v docker >/dev/null 2>&1; then
  # Ignore any customized remote Docker context. Never inspect secret config.
  unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH
  docker --host unix:///var/run/docker.sock info --format 'Docker {{.ServerVersion}} running={{.ContainersRunning}} cpus={{.NCPU}} memory={{.MemTotal}}' &&
    docker --host unix:///var/run/docker.sock stats --no-stream --format 'container CPU={{.CPUPerc}} memory={{.MemUsage}} pids={{.PIDs}}'
else
  echo 'local Docker stats unavailable'
fi
