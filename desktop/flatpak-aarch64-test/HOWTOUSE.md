# HOW TO USE

## Purpose

This document provides instructions on how to summon an aarch64 VM on Azure for testing this App's build, runtime and UAT.

## Steps

1. Install the Azure CLI on your local machine.
```bash
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
```

2. Execute each step in [azure_vm_flow.sh](./azure_vm_flow.sh) except the latest step `down` which is to shut down and terminate the rented VM.
* If `up` does not work, you can try to change `LOCATION` and `SIZE` to make it work.
* The size I finally used is `Standard_D2ps_v6`
* By the way, you might need to regist your quota through
```bash
az provider register --namespace Microsoft.Compute
```

3. scp vm_commands.sh to the rented VM.
```bash
scp vm_commands.sh azureuser@<vm_ip>:~/
```
(You might need to cleanup old fingerprints if this is not the first time creating this VM)
```bash
ssh-keygen -R <vm_ip>
```

4. Execute vm_commands.sh step by step
```bash
ssh azureuser@<vm_ip>
chmod +x vm_commands.sh
./vm_commands.sh
```
5. UAT
Open the RDP port on the VM using the Azure CLI:
```bash
az vm open-port \
    --resource-group rg-nbl-arm64 \
    --name vm-nbl-arm64 \
    --port 3389 \
    --priority 1010
```

On your local machine, you need something like Remmina or any other RDP/VNC client to connect to the rented VM for UAT.
```bash
sudo apt-get update
sudo apt-get install -y remmina remmina-plugin-rdp
remmina
```

6. After executing all steps in `vm_commands.sh`, you can shut down and terminate the rented VM by executing the `down` step in [azure_vm_flow.sh](./azure_vm_flow.sh).
```bash
./azure_vm_flow.sh down
```