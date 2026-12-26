"""Windows 10+ per-judge memory/process guard. Requires only Python's stdlib.

    python guarded-node.py node.exe worker.cjs node-1 18088
    python guarded-node.py node.exe --check

The wrapper owns the sole non-inheritable job handle. Windows associates Node
with the job at creation (no unguarded start or orphaned suspended process).
The enclosing benchmark job, if present, still limits the entire host.
"""
import ctypes as C
from ctypes import wintypes as W
import os
from pathlib import Path
import shutil
import subprocess
import sys

if os.name != 'nt':
    raise SystemExit('guarded-node.py requires Windows 10 or later')

import msvcrt

K = C.WinDLL('kernel32', use_last_error=True)
PTR, SIZE = C.c_void_p, C.c_size_t
DWORD, HANDLE = W.DWORD, W.HANDLE
SITE = Path(__file__).resolve().parent


class Limits(C.Structure):
    # JOBOBJECT_EXTENDED_LIMIT_INFORMATION, including the basic limits and IO counters.
    _fields_ = [('process_time', C.c_int64), ('job_time', C.c_int64), ('flags', DWORD),
                ('min_set', SIZE), ('max_set', SIZE), ('active_limit', DWORD),
                ('affinity', SIZE), ('priority', DWORD), ('scheduling', DWORD),
                ('io', C.c_uint64 * 6), ('process_mem', SIZE), ('job_mem', SIZE),
                ('peak_process', SIZE), ('peak_job', SIZE)]


class Startup(C.Structure):
    # STARTUPINFOEXW
    _fields_ = [('size', DWORD), ('reserved', PTR), ('desktop', PTR), ('title', PTR),
                ('position_sizes_fill', DWORD * 7), ('flags', DWORD), ('window', W.WORD),
                ('reserved_size', W.WORD), ('reserved_data', PTR),
                ('stdin', HANDLE), ('stdout', HANDLE), ('stderr', HANDLE), ('attrs', PTR)]


class Process(C.Structure):
    _fields_ = [('process', HANDLE), ('thread', HANDLE), ('pid', DWORD), ('tid', DWORD)]


def api(name, returns, *args):
    fn = getattr(K, name)
    fn.restype, fn.argtypes = returns, args
    return fn


create_job = api('CreateJobObjectW', HANDLE, PTR, W.LPCWSTR)
set_job = api('SetInformationJobObject', W.BOOL, HANDLE, C.c_int, PTR, DWORD)
query_job = api('QueryInformationJobObject', W.BOOL, HANDLE, C.c_int, PTR, DWORD, PTR)
init_attrs = api('InitializeProcThreadAttributeList', W.BOOL, PTR, DWORD, DWORD, PTR)
set_attr = api('UpdateProcThreadAttribute', W.BOOL, PTR, DWORD, SIZE, PTR, SIZE, PTR, PTR)
free_attrs = api('DeleteProcThreadAttributeList', None, PTR)
create_process = api('CreateProcessW', W.BOOL, W.LPCWSTR, W.LPWSTR, PTR, PTR, W.BOOL,
                     DWORD, PTR, W.LPCWSTR, PTR, PTR)
wait = api('WaitForSingleObject', DWORD, HANDLE, DWORD)
exit_code = api('GetExitCodeProcess', W.BOOL, HANDLE, PTR)
close = api('CloseHandle', W.BOOL, HANDLE)

EXTENDED_LIMITS = 9
ACTIVE_PROCESS, JOB_MEMORY, KILL_ON_CLOSE = 0x8, 0x200, 0x2000
JOB_LIST, HANDLE_LIST = 0x2000D, 0x20002
EXTENDED_STARTUP = 0x80000


def checked(result):
    if not result:
        raise C.WinError(C.get_last_error())
    return result


def read_limits(job):
    actual = Limits()
    checked(query_job(job, EXTENDED_LIMITS, C.byref(actual), C.sizeof(actual), None))
    return actual


def configure(job, mib, processes):
    flags = ACTIVE_PROCESS | JOB_MEMORY | KILL_ON_CLOSE
    limits = Limits(flags=flags, job_mem=mib << 20, active_limit=processes)
    checked(set_job(job, EXTENDED_LIMITS, C.byref(limits), C.sizeof(limits)))
    actual = read_limits(job)
    if (actual.flags & flags != flags or actual.job_mem != limits.job_mem or
            actual.active_limit != limits.active_limit):
        raise RuntimeError('Windows did not apply the per-node limits')


def launch(job, command, stdin):
    size = SIZE()
    init_attrs(None, 2, 0, C.byref(size))
    attrs = C.create_string_buffer(size.value)
    checked(init_attrs(attrs, 2, 0, C.byref(size)))
    inherited = {}
    try:
        jobs = (HANDLE * 1)(job)
        checked(set_attr(attrs, 0, JOB_LIST, jobs, C.sizeof(jobs), None, None))
        # No job handle, database handles, or other caller handles may be inherited.
        handles = [msvcrt.get_osfhandle(f.fileno()) for f in (stdin, sys.stdout, sys.stderr)]
        for h in set(handles):
            inherited[h] = os.get_handle_inheritable(h)
            os.set_handle_inheritable(h, True)
        values = (HANDLE * len(inherited))(*inherited)
        checked(set_attr(attrs, 0, HANDLE_LIST, values, C.sizeof(values), None, None))
        startup = Startup(size=C.sizeof(Startup), flags=0x101, window=0,
                          stdin=handles[0], stdout=handles[1], stderr=handles[2],
                          attrs=C.cast(attrs, PTR))
        proc = Process()
        cmdline = C.create_unicode_buffer(subprocess.list2cmdline(command))
        checked(create_process(command[0], cmdline, None, None, True, EXTENDED_STARTUP,
                               None, str(SITE), C.byref(startup), C.byref(proc)))
        close(proc.thread)
        return proc
    finally:
        free_attrs(attrs)
        for h, original in inherited.items():
            os.set_handle_inheritable(h, original)


# Standalone offline smoke check. No credentials, server, queue or submitted
# programs are needed. The small child would outlive Node without job cleanup.
CHECK = r"""
const {chromium}=require(process.env.PW_MODULE||'playwright');
(async()=>{
  const browser=await chromium.launch({chromiumSandbox:true,
    executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({offline:true});
    if (page.url()!=='about:blank') throw Error('unexpected page');
    console.log('PASS sandboxed blank page', process.env.QUEST_WRAPPER_PID);
  } finally { await browser.close(); }
  const child=require('node:child_process').spawn(process.execPath,
    ['-e','setTimeout(()=>{},10000)'],{stdio:'ignore',windowsHide:true});
  console.log('cleanup probe PID',child.pid);
  child.unref();
})().catch(e=>{console.error(e.message);process.exitCode=1});
"""


def main(args):
    exe = shutil.which(args[0]) if args else None
    if not exe or Path(exe).name.lower() != 'node.exe':
        raise SystemExit('Expected node.exe worker.cjs NODE_ID PORT or node.exe --check')
    if args[1:] == ['--check']:
        os.environ.pop('QUEST_JUDGE_KEY', None)
        command = [exe, '-e', CHECK]
    elif len(args) == 4 and Path(args[1]).resolve() == SITE / 'worker.cjs':
        command = [exe, str(SITE / 'worker.cjs'), args[2], args[3]]
    else:
        raise SystemExit('Expected worker.cjs NODE_ID PORT (run from site/) or --check')
    mib = int(os.environ.get('QUEST_NODE_MIB', '1536'))
    processes = int(os.environ.get('QUEST_NODE_PROCESSES', '32'))
    if not 256 <= mib <= 4096 or not 8 <= processes <= 128:
        raise SystemExit('Expected 256..4096 MiB and 8..128 processes')
    os.environ['QUEST_WRAPPER_PID'] = str(os.getpid())
    job = checked(create_job(None, None))
    try:
        configure(job, mib, processes)
        with open(os.devnull, 'rb') as stdin:
            proc = launch(job, command, stdin)
        try:
            print(f'Guard PID={os.getpid()} node={proc.pid} cap={mib}MiB processes={processes}', flush=True)
            while True:
                result = wait(proc.process, 500)
                if result == 0:
                    break
                if result != 258:  # WAIT_TIMEOUT
                    raise C.WinError(C.get_last_error())
            code = DWORD()
            checked(exit_code(proc.process, C.byref(code)))
            peak = read_limits(job).peak_job / (1 << 20)
            print(f'Guard exit={code.value} peakCommitMiB={peak:.2f}', flush=True)
            return code.value
        finally:
            close(proc.process)
    finally:
        close(job)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
