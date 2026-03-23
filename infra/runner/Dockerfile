FROM quay.io/jupyter/pytorch-notebook:python-3.12

USER jovyan

WORKDIR /home/jovyan

# Create necessary directories
RUN mkdir -p /home/jovyan/.jupyter /home/jovyan/.config/matplotlib

# Copy Jupyter configuration
COPY --chown=jovyan:users jupyter_notebook_config.py /home/jovyan/.jupyter/jupyter_notebook_config.py

# Set matplotlib config
ENV MPLCONFIGDIR=/home/jovyan/.config/matplotlib

# Healthcheck to verify Jupyter is running
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD jupyter notebook list || exit 1
