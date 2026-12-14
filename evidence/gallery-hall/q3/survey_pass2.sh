#!/bin/bash
cd /home/user/workspace/dte
BASEHIDE=gallery_shell_liner DRAWS=30 VIEW=near node out/work/q3/t/survey2.mjs /dev/shm/q3/dist_t12 out/work/q3/survey_rows_shell.json > /dev/shm/q3/survey_shell.log 2>&1
until [ "$(pgrep -fc '[c]hrom')" = "0" ]; do sleep 2; done
DRAWS=30 VIEW=near node out/work/q3/t/survey.mjs /dev/shm/q3/dist_t12 out/work/q3/survey_rows_rerun.json > /dev/shm/q3/survey_rerun.log 2>&1
echo PASS2_DONE >> /dev/shm/q3/survey_rerun.log
