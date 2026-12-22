FROM ubuntu:24.04
RUN apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends cmake g++ make git ca-certificates libopencv-dev python3-venv python3-dev colmap >/dev/null && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /v && /v/bin/pip -q install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu && /v/bin/pip -q install --no-cache-dir pycolmap numpy opencv-python-headless scikit-image pillow lpips scipy
COPY OpenSplat /os
RUN mkdir /os/build && cd /os/build && cmake -DCMAKE_BUILD_TYPE=Release -DGPU_RUNTIME=CPU -DCMAKE_PREFIX_PATH=$(/v/bin/python -c 'import torch;print(torch.utils.cmake_prefix_path)') .. && make -j12
ENV PATH=/v/bin:/os/build:$PATH
