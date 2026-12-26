"""Launch the local benchmark host under one Windows job (requires pywin32).

Run from site/: python limit.py pwsh -NoProfile -File bench-host.ps1
The host script must shut down its own children. Closing the job does not kill them.
"""
import ctypes as ct
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

import win32api
import win32con
import win32event
import win32job
import win32process


CAP = 4 * 1024**3
LIMITS = win32job.JobObjectExtendedLimitInformation
ACCOUNTING = win32job.JobObjectBasicAccountingInformation


def pick_cpus():
    """Select one allowed logical CPU per physical core in the current group."""
    allowed, _ = win32process.GetProcessAffinityMask(win32api.GetCurrentProcess())

    class ProcessorInfo(ct.Structure):
        _fields_ = [('mask', ct.c_size_t), ('relationship', ct.c_int),
                    ('details', ct.c_uint64 * 2)]

    query = ct.WinDLL('kernel32', use_last_error=True).GetLogicalProcessorInformation
    query.argtypes = [ct.POINTER(ProcessorInfo), ct.POINTER(ct.c_uint32)]
    query.restype = ct.c_int
    length = ct.c_uint32()
    query(None, ct.byref(length))
    info = (ProcessorInfo * (length.value // ct.sizeof(ProcessorInfo)))()
    if not query(info, ct.byref(length)):
        raise ct.WinError(ct.get_last_error())
    choices = []
    for entry in info:
        mask = entry.mask & allowed
        if entry.relationship == 0 and mask:  # RelationProcessorCore
            choices.append((mask & -mask).bit_length() - 1)
    if len(choices) >= 2:
        return sorted(choices)[:2], True
    alternatives = [i for i in range(allowed.bit_length()) if allowed & (1 << i)]
    if len(alternatives) < 2:
        raise RuntimeError('The parent affinity mask needs at least two logical CPUs')
    return alternatives[:2], False


def launch(job, argv):
    # Assign before any host code executes, so every descendant inherits the cap.
    exe = shutil.which(argv[0])
    if not exe:
        raise FileNotFoundError(argv[0])
    startup = win32process.STARTUPINFO()
    startup.dwFlags = win32con.STARTF_USESHOWWINDOW
    startup.wShowWindow = win32con.SW_HIDE
    proc, thread, pid, _ = win32process.CreateProcess(
        exe, subprocess.list2cmdline([exe, *argv[1:]]), None, None, True,
        win32process.CREATE_SUSPENDED, None, None, startup)
    try:
        win32job.AssignProcessToJobObject(job, proc)
        win32process.ResumeThread(thread)
    except Exception:
        # Only the suspended host we just created, before it could start services.
        win32process.TerminateProcess(proc, 1)
        proc.Close()
        raise
    finally:
        thread.Close()
    return proc, pid


def main(argv):
    cpus, separate = pick_cpus()
    mask = sum(1 << cpu for cpu in cpus)
    job = win32job.CreateJobObject(None, '')
    limits = win32job.QueryInformationJobObject(job, LIMITS)
    limits['BasicLimitInformation'].update(
        LimitFlags=win32job.JOB_OBJECT_LIMIT_JOB_MEMORY | win32job.JOB_OBJECT_LIMIT_AFFINITY,
        Affinity=mask)
    limits['JobMemoryLimit'] = CAP
    win32job.SetInformationJobObject(job, LIMITS, limits)
    configured = win32job.QueryInformationJobObject(job, LIMITS)
    if (configured['BasicLimitInformation']['Affinity'] != mask or
            configured['JobMemoryLimit'] != CAP):
        raise RuntimeError('Windows did not apply the requested limits')
    report = Path(os.environ.get('QUEST_LIMIT_REPORT', '.local/limit.json'))
    report.parent.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    process, pid = launch(job, argv)
    print('Job started, host PID', pid, 'logical CPUs', cpus, 'commit cap 4096 MiB', flush=True)
    peak = 0
    try:
        while True:
            done = win32event.WaitForSingleObject(process, 250) == win32event.WAIT_OBJECT_0
            times = win32job.QueryInformationJobObject(job, ACCOUNTING)
            peak = max(peak, times['ActiveProcesses'])
            if done:
                break
        code = win32process.GetExitCodeProcess(process)
        elapsed = time.monotonic() - started
        mem = win32job.QueryInformationJobObject(job, LIMITS)
        user, kernel = (times[k] / 1e7 for k in ('TotalUserTime', 'TotalKernelTime'))
        result = {
            'hostPid': pid, 'hostExitCode': code, 'logicalCpus': cpus,
            'separatePhysicalCores': separate, 'affinityMask': mask,
            'memoryLimitBytes': CAP, 'peakCommitBytes': mem['PeakJobMemoryUsed'],
            'peakCommitMiB': round(mem['PeakJobMemoryUsed'] / 2**20, 2),
            'elapsedSeconds': round(elapsed, 3), 'userSeconds': round(user, 3),
            'kernelSeconds': round(kernel, 3), 'cpuSeconds': round(user + kernel, 3),
            'meanCpuPercentOfTwoCores': round((user + kernel) / (2 * elapsed) * 100, 2),
            'activeProcesses': times['ActiveProcesses'], 'totalProcesses': times['TotalProcesses'],
            'peakActiveProcessesSampled': peak, 'sampleIntervalMs': 250,
        }
        text = json.dumps(result, indent=2)
        report.write_text(text + '\n', encoding='utf-8')
        print(text, flush=True)
        return code
    finally:
        process.Close()
        job.Close()


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:] or ['pwsh', '-NoProfile', '-File', 'bench-host.ps1']))
