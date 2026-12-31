"""Install or verify the pinned local model files on Windows x64."""

import argparse
import hashlib
import subprocess
import sys
import urllib.request

from models14 import fetch, model_dir


ENCODER_REVISION = '1110a243fdf4706b3f48f1d95db1a4f5529b4d41'
ENCODER_FILES = {
    'vocab.txt': ('vocab.txt', '07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3'),
    'encoder.onnx': ('onnx/model_quint8_avx2.onnx', 'b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21'),
}


def verify(path, expected):
    with path.open('rb') as model_file:
        if hashlib.file_digest(model_file, 'sha256').hexdigest() != expected:
            raise ValueError(f'Checksum mismatch for {path.name}.')
    print(f'Verified {path.name}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-only', action='store_true', help='Check existing files and runtime without downloading.')
    args = parser.parse_args()
    from hybrid import digest, model_key, runtime, weights

    cpu = model_dir / 'cpu12'
    if not args.verify_only:
        if not (cpu / 'llama_cpp').exists():
            cpu.mkdir(parents=True, exist_ok=True)
            subprocess.run([
                sys.executable, '-m', 'pip', 'install', '--target', str(cpu),
                '--only-binary=:all:', '--no-deps', 'llama-cpp-python==0.3.18',
                'diskcache==5.6.3', '--extra-index-url',
                'https://abetlen.github.io/llama-cpp-python/whl/cpu',
            ], check=True)
        fetch(model_key)
        runtime.mkdir(parents=True, exist_ok=True)
    else:
        verify(weights, digest)

    sys.path.insert(0, str(cpu))
    import llama_cpp
    import onnxruntime

    for name, (source, checksum) in ENCODER_FILES.items():
        target = runtime / name
        if not args.verify_only and not target.is_file():
            temp = target.with_suffix('.part')
            url = f'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/{ENCODER_REVISION}/{source}'
            urllib.request.urlretrieve(url, temp)
            verify(temp, checksum)
            temp.replace(target)
        else:
            verify(target, checksum)
    print(f'Runtime ready with llama-cpp-python {llama_cpp.__version__} and ONNX Runtime {onnxruntime.__version__}.')


if __name__ == '__main__':
    main()
