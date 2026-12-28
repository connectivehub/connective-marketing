#!/bin/sh
# usage: setup.sh <empty dir>   builds the vitsm package from malaya-speech's VITS code
set -e
D=$1; mkdir -p "$D/dl" "$D/x" "$D/vitsm"
pip install -q --break-system-packages torch scipy numpy soundfile praat-parselmouth
pip download -q --no-deps malaya-speech==1.3.0.2 -d "$D/dl"
python3 -I -m zipfile -e "$D"/dl/*.whl "$D/x"
cp "$D"/x/malaya_speech/torch_model/vits/*.py "$D/vitsm/"; touch "$D/vitsm/__init__.py"
cd "$D/vitsm"
sed -i 's/malaya_speech\.torch_model\.vits/vitsm/g; s/^from \. import/from vitsm import/; s/^from \.\([a-z_]*\) import/from vitsm.\1 import/; /^@torch\.jit\.script/d' *.py
# per-token duration control
sed -i 's/max_len=None):$/max_len=None, dur=None):/; s/w = torch.exp(logw) \* x_mask \* length_scale$/w = torch.exp(logw) * x_mask * length_scale\n        if dur is not None: w = w * dur/' model_infer.py
echo "done: VITS_CODE=$D"
